<?php

namespace Tests\Unit\Domains\Auth\Services;

use App\Domains\Auth\Enums\OtpContext;
use App\Domains\Auth\Enums\OtpSendStatus;
use App\Domains\Auth\Services\OtpService;
use App\Models\User;
use App\Support\Mail\OtpDeliveryContext;
use App\Support\Mail\OtpMail;
use App\Support\Sms\Contracts\SmsSender;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use ReflectionMethod;
use Tests\TestCase;

class OtpServiceTest extends TestCase
{
    use RefreshDatabase;

    private OtpService $service;

    protected function setUp(): void
    {
        parent::setUp();
        $this->service = app(OtpService::class);
    }

    /**
     * The code read from the queued mail — the only channel tests may learn
     * the plaintext from, since send() stopped returning it.
     */
    private function deliveredCode(): string
    {
        $mails = Mail::queued(OtpMail::class);

        if ($mails->isEmpty()) {
            $this->fail('No OTP mail was queued, so no code was delivered.');
        }

        return $mails->last()->code();
    }

    private function smsCode(array $sent): string
    {
        preg_match('/\d{6}/', $sent[0]['message'], $matches);

        return $matches[0];
    }

    public function test_email_send_queues_otp_mail_to_the_recipient(): void
    {
        $user = User::factory()->create();
        Mail::fake();

        $this->service->send($user, 'email', OtpContext::Login, 'jane@example.com');

        Mail::assertQueued(
            OtpMail::class,
            fn (OtpMail $mail): bool => $mail->hasTo('jane@example.com'),
        );

        $this->assertSame(6, strlen($this->deliveredCode()));
    }

    public function test_send_returns_nothing(): void
    {
        // The plaintext code must not leave the issuing service — a return
        // value is how a future caller would accidentally surface it.
        $method = new ReflectionMethod(OtpService::class, 'send');

        $this->assertSame('void', $method->getReturnType()->getName());
    }

    public function test_email_send_forwards_delivery_context_to_the_mail(): void
    {
        $user = User::factory()->create();
        Mail::fake();

        $issuedAt = now();

        $this->service->send(
            $user,
            'email',
            OtpContext::Login,
            'jane@example.com',
            new OtpDeliveryContext('192.168.1.42', $issuedAt),
        );

        Mail::assertQueued(
            OtpMail::class,
            function (OtpMail $mail) use ($issuedAt): bool {
                $delivery = $mail->deliveryContext();

                return $delivery !== null
                    && $delivery->ipAddress === '192.168.1.42'
                    && $delivery->issuedAt?->timestamp === $issuedAt->timestamp;
            },
        );
    }

    public function test_email_send_without_delivery_context_queues_mail_without_one(): void
    {
        $user = User::factory()->create();
        Mail::fake();

        $this->service->send($user, 'email', OtpContext::Login, 'jane@example.com');

        Mail::assertQueued(
            OtpMail::class,
            fn (OtpMail $mail): bool => $mail->deliveryContext() === null,
        );
    }

    public function test_mobile_send_does_not_queue_mail(): void
    {
        $user = User::factory()->create();
        $sender = new class implements SmsSender
        {
            public array $sent = [];

            public function send(string $phone, string $message): void
            {
                $this->sent[] = ['phone' => $phone, 'message' => $message];
            }
        };
        app()->instance(SmsSender::class, $sender);
        Mail::fake();

        $this->service->send($user, 'mobile', OtpContext::Login);

        Mail::assertNothingQueued();
        $this->assertSame([], $sender->sent);
    }

    public function test_mobile_send_delivers_sms_when_recipient_is_given(): void
    {
        $user = User::factory()->create();
        $sender = new class implements SmsSender
        {
            public array $sent = [];

            public function send(string $phone, string $message): void
            {
                $this->sent[] = ['phone' => $phone, 'message' => $message];
            }
        };
        app()->instance(SmsSender::class, $sender);
        Mail::fake();

        $this->service->send($user, 'mobile', OtpContext::Login, '+989121112233');

        Mail::assertNothingQueued();
        $this->assertCount(1, $sender->sent);
        $this->assertSame('+989121112233', $sender->sent[0]['phone']);

        // The SMS carried the real code: it verifies.
        $this->assertTrue(
            $this->service->verify($user, 'mobile', OtpContext::Login, $this->smsCode($sender->sent)),
        );
    }

    public function test_mobile_send_without_recipient_does_not_deliver_sms(): void
    {
        $user = User::factory()->create();
        $sender = new class implements SmsSender
        {
            public array $sent = [];

            public function send(string $phone, string $message): void
            {
                $this->sent[] = ['phone' => $phone, 'message' => $message];
            }
        };
        app()->instance(SmsSender::class, $sender);

        $this->service->send($user, 'mobile', OtpContext::Login);

        $this->assertSame([], $sender->sent);
    }

    public function test_email_send_without_recipient_does_not_queue_mail(): void
    {
        $user = User::factory()->create();
        Mail::fake();

        $this->service->send($user, 'email', OtpContext::Login);

        Mail::assertNothingQueued();
    }

    public function test_email_channel_uses_separate_ttl(): void
    {
        $user = User::factory()->create();
        Mail::fake();

        $this->service->send($user, 'email', OtpContext::Login, 'jane@example.com');

        $code = $this->deliveredCode();
        $data = Cache::get("otp:login:user:{$user->id}:email");
        $this->assertNotNull($data);
        $this->assertTrue(Hash::check($code, $data['hash']));
        $this->assertNotSame($code, $data['hash'], 'stored value must be the hash, not plaintext');

        $emailTtl = (int) config('otp.ttl_email', 300);
        $expected = now()->addSeconds($emailTtl)->timestamp;
        $this->assertSame($expected, (int) $data['expires_at']);
    }

    public function test_generated_code_is_real_random_six_digits(): void
    {
        $user = User::factory()->create();
        Mail::fake();

        $codes = [];
        for ($i = 0; $i < 5; $i++) {
            $this->service->send($user, 'email', OtpContext::Login, 'jane@example.com');
            $codes[] = $this->deliveredCode();
            $this->service->verify($user, 'email', OtpContext::Login, $codes[$i]);
        }

        $this->assertCount(5, array_unique($codes), 'codes should not all be identical');
        foreach ($codes as $code) {
            $this->assertMatchesRegularExpression('/^\d{6}$/', $code);
            $this->assertNotSame('123456', $code);
        }
    }

    public function test_verify_consumes_the_code_exactly_once(): void
    {
        $user = User::factory()->create();
        Mail::fake();

        $this->service->send($user, 'email', OtpContext::Login, 'jane@example.com');
        $code = $this->deliveredCode();

        $this->assertTrue($this->service->verify($user, 'email', OtpContext::Login, $code));
        $this->assertFalse(
            $this->service->verify($user, 'email', OtpContext::Login, $code),
            'a consumed code must never verify a second time',
        );
    }

    public function test_wrong_code_does_not_consume_the_stored_hash(): void
    {
        $user = User::factory()->create();
        Mail::fake();

        $this->service->send($user, 'email', OtpContext::Login, 'jane@example.com');
        $code = $this->deliveredCode();

        $this->assertFalse($this->service->verify($user, 'email', OtpContext::Login, '000000'));
        $this->assertTrue($this->service->verify($user, 'email', OtpContext::Login, $code));
    }

    public function test_send_with_cooldown_sends_once_until_expiry(): void
    {
        $user = User::factory()->create();

        $first = $this->service->sendWithCooldown($user, 'email', OtpContext::Login, 'jane@example.com');
        $second = $this->service->sendWithCooldown($user, 'email', OtpContext::Login, 'jane@example.com');

        $this->assertSame(OtpSendStatus::Sent, $first);
        $this->assertSame(OtpSendStatus::AlreadySent, $second);
    }

    public function test_pull_pending_value_returns_the_value_exactly_once(): void
    {
        $user = User::factory()->create();

        $this->service->storePendingValue($user, 'email', OtpContext::VerifyEmail, 'jane@example.com');

        $this->assertSame('jane@example.com', $this->service->pullPendingValue($user, 'email', OtpContext::VerifyEmail));
        $this->assertNull($this->service->pullPendingValue($user, 'email', OtpContext::VerifyEmail));
    }
}
