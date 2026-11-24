<?php

use App\Domains\Auth\Enums\GrantPurpose;
use App\Domains\Auth\Enums\OtpContext;
use App\Domains\Auth\Services\OtpService;
use App\Domains\Cv\Models\Cv;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;

/**
 * Helper: a draft CV behind the `cv` entry of the grant registry.
 */
function grantAccessCv(): Cv
{
    return Cv::create([
        'first_name' => 'Grant',
        'last_name' => 'Applicant',
        'email' => 'grant-applicant@example.com',
        'mobile' => '09121234567',
        'status' => 'draft',
        'mobile_verified_at' => now(),
        'email_verified_at' => now(),
    ]);
}

/**
 * Helper: a valid, unexpired access-protected OTP for the CV's mobile
 * channel, in exactly the shape OtpService::send() stores.
 */
function seedAccessGrantOtp(Cv $cv, string $code = '123456'): void
{
    $expiresAt = now()->addSeconds(120);

    Cache::put(
        "otp:access_protected:cv:{$cv->uuid}:mobile",
        [
            'hash' => Hash::make($code),
            'expires_at' => $expiresAt->timestamp,
        ],
        $expiresAt,
    );
}

describe('the grant access http surface', function () {
    describe('requesting access', function () {
        it('sends an OTP for a known entity and reports it', function () {
            $cv = grantAccessCv();

            $this->postJson("/api/cv/{$cv->uuid}/request-access")
                ->assertStatus(200)
                ->assertJson([
                    'message' => __('questionnaire.questionnaire.otp_sent'),
                    'code_sent' => true,
                ])
                ->assertJsonStructure(['expires_in']);

            // The code was really issued for this row, not just claimed.
            expect(Cache::has("otp:access_protected:cv:{$cv->uuid}:mobile"))->toBeTrue();
        });

        it('answers already-sent without re-sending', function () {
            $cv = grantAccessCv();
            seedAccessGrantOtp($cv, '654321');

            // A second request while the first code is still valid: the
            // response must say so, and the stored hash must survive.
            $this->postJson("/api/cv/{$cv->uuid}/request-access")
                ->assertStatus(200)
                ->assertJson([
                    'message' => __('questionnaire.questionnaire.otp_already_sent'),
                    'code_sent' => false,
                ]);

            // Still verifiable with the ORIGINAL code — no re-send happened.
            $this->postJson("/api/cv/{$cv->uuid}/verify-access-otp", ['otp' => '654321'])
                ->assertStatus(200)
                ->assertJsonPath('message', __('grants.access_granted'));
        });

        it('rejects an unknown entity with 422', function () {
            $cv = grantAccessCv();

            $this->postJson("/api/nope/{$cv->uuid}/request-access")
                ->assertStatus(422)
                ->assertJsonPath('message', __('grants.unknown_entity'));
        });

        it('answers 404 for a missing uuid', function () {
            $this->postJson('/api/cv/00000000-0000-0000-0000-000000000000/request-access')
                ->assertStatus(404);
        });
    });

    describe('verifying the access OTP', function () {
        it('rejects a wrong code with 422', function () {
            $cv = grantAccessCv();
            seedAccessGrantOtp($cv, '123456');

            $this->postJson("/api/cv/{$cv->uuid}/verify-access-otp", ['otp' => '000000'])
                ->assertStatus(422)
                ->assertJsonPath('message', __('questionnaire.questionnaire.otp_invalid'));
        });

        it('answers the lockout with 429 and a retry hint', function () {
            $cv = grantAccessCv();

            // Five failed attempts already counted against this row: the
            // next verification must be refused before the code is checked.
            $key = "otp-attempts:access_protected:cv:{$cv->uuid}:mobile";
            for ($i = 0; $i < config('otp.attempts.limit', 5); $i++) {
                RateLimiter::hit($key, config('otp.attempts.period', 300));
            }

            $response = $this->postJson("/api/cv/{$cv->uuid}/verify-access-otp", ['otp' => '123456'])
                ->assertStatus(429)
                ->assertJsonStructure(['message', 'retry_after']);

            // The lockout copy and the retry hint must agree on the seconds.
            $seconds = $response->json('retry_after');

            expect($response->json('message'))
                ->toBe(__('questionnaire.questionnaire.otp_locked', ['seconds' => $seconds]))
                ->and($seconds)->toBeInt();
        });

        it('issues a reusable access token for the right code', function () {
            $cv = grantAccessCv();
            seedAccessGrantOtp($cv, '123456');

            $response = $this->postJson("/api/cv/{$cv->uuid}/verify-access-otp", ['otp' => '123456'])
                ->assertStatus(200)
                ->assertJson([
                    'message' => __('grants.access_granted'),
                ])
                ->assertJsonStructure(['access_token', 'expires_in']);

            $token = $response->json('access_token');
            expect($token)->toBeString()->toHaveLength(64);

            // The token is the grant the middleware redeems: a view request
            // with it passes, which is the whole point of the endpoint.
            $this->withHeader('X-Access-Token', $token)
                ->getJson("/api/cv/{$cv->uuid}")
                ->assertStatus(200);

            // And it is reusable — grants are not single-use.
            $this->withHeader('X-Access-Token', $token)
                ->getJson("/api/cv/{$cv->uuid}")
                ->assertStatus(200);
        });

        it('honours the purpose a verification asks for', function () {
            $cv = grantAccessCv();
            seedAccessGrantOtp($cv, '123456');

            // A view-only grant must not open an editing route.
            $token = $this->postJson("/api/cv/{$cv->uuid}/verify-access-otp", [
                'otp' => '123456',
                'purpose' => 'view',
            ])->json('access_token');

            $this->withHeader('X-Access-Token', $token)
                ->putJson("/api/cv/{$cv->uuid}/sections/personal-info", [])
                ->assertStatus(401)
                ->assertJsonPath('message', __('grants.access_denied'));
        });
    });

    describe('the existence check', function () {
        it('answers 204 without any auth', function () {
            $cv = grantAccessCv();

            $this->getJson("/api/cv/{$cv->uuid}/exists")->assertNoContent();
        });

        it('rejects an unknown entity with 422', function () {
            $cv = grantAccessCv();

            $this->getJson("/api/nope/{$cv->uuid}/exists")
                ->assertStatus(422)
                ->assertJsonPath('message', __('grants.unknown_entity'));
        });

        it('answers 404 for a missing uuid', function () {
            $this->getJson('/api/cv/00000000-0000-0000-0000-000000000000/exists')
                ->assertStatus(404);
        });
    });

    describe('the grant.access middleware', function () {
        it('admits a request whose token covers the purpose', function () {
            $cv = grantAccessCv();

            $token = app(OtpService::class)->issueGrant(
                $cv,
                'mobile',
                OtpContext::AccessProtected,
                GrantPurpose::Edit,
            );

            // Edit covers view: the read route opens with an edit grant.
            $this->withHeader('X-Access-Token', $token)
                ->getJson("/api/cv/{$cv->uuid}")
                ->assertStatus(200);
        });

        it('denies a request without a token', function () {
            $cv = grantAccessCv();

            $this->getJson("/api/cv/{$cv->uuid}")
                ->assertStatus(401)
                ->assertJsonPath('message', __('grants.access_denied'));
        });

        it('denies a token that does not cover the purpose', function () {
            $cv = grantAccessCv();

            $token = app(OtpService::class)->issueGrant(
                $cv,
                'mobile',
                OtpContext::AccessProtected,
                GrantPurpose::View,
            );

            // View does not cover edit: the writing route stays closed.
            $this->withHeader('X-Access-Token', $token)
                ->postJson("/api/cv/{$cv->uuid}/submit")
                ->assertStatus(401)
                ->assertJsonPath('message', __('grants.access_denied'));
        });
    });

    describe('the route contract after the move into the Auth domain', function () {
        it('keeps the three public grant routes at their URLs and names', function () {
            $uuid = '11111111-1111-1111-1111-111111111111';

            $path = fn (string $name): string => parse_url(route($name, ['entity' => 'cv', 'uuid' => $uuid]), PHP_URL_PATH);

            expect($path('grants.request-access'))->toBe("/api/cv/{$uuid}/request-access")
                ->and($path('grants.verify-access-otp'))->toBe("/api/cv/{$uuid}/verify-access-otp")
                ->and($path('grants.exists'))->toBe("/api/cv/{$uuid}/exists");
        });
    });
});
