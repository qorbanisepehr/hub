<?php

namespace App\Domains\Auth\Concerns;

use App\Contracts\CandidateService;
use App\Domains\Auth\Enums\GrantPurpose;
use App\Domains\Auth\Enums\OtpContext;
use App\Domains\Auth\Enums\OtpSendStatus;
use App\Domains\Auth\Models\PendingVerification;
use App\Domains\Auth\Requests\Candidate\InitCandidateRequest;
use App\Domains\Auth\Requests\Candidate\VerifyInitOtpRequest;
use App\Domains\Auth\Requests\Candidate\VerifyOtpCodeRequest;
use App\Domains\Auth\Services\GrantResolver;
use App\Domains\Auth\Services\OtpService;
use App\Domains\Auth\Services\SessionGrantStore;
use App\Support\MobileNumber;
use App\Support\ValidationRules;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Arr;

/**
 * Shared public candidate `init` -> `verify-init-otp` sequence for grant
 * entities whose draft record is created from a PendingVerification (Cv and
 * Questionnaire).
 *
 * Consuming controllers supply per-entity metadata (type key, model, service,
 * resource, and the "finalized" predicate - e.g. approved vs reviewed) and
 * already provide `OtpResponder` plus `OtpService`/`SessionGrantStore`.
 *
 * @property OtpService $otpService
 * @property SessionGrantStore $sessionGrants
 * @property GrantResolver $grantResolver
 *
 * @method \Illuminate\Http\JsonResponse otpLockedResponse(\App\Contracts\OtpVerifiable $verifiable, string $channel, \App\Domains\Auth\Enums\OtpContext $context)
 * @method \Illuminate\Http\JsonResponse|null respondToVerification(\App\Contracts\OtpVerifiable $verifiable, string $channel, \App\Domains\Auth\Enums\OtpContext $context, \App\Domains\Auth\Enums\OtpVerifyStatus $status)
 * @method string otpLang(string $key, array $replace = [])
 */
trait InitiatesCandidate
{
    /** Grant entity key, e.g. `cv` or `questionnaire`. */
    abstract protected function candidateType(): string;

    /** @return class-string */
    abstract protected function candidateModel(): string;

    /** Service exposing `create(array $baseData)` and `findByUuidOrFail(string $uuid)`. */
    abstract protected function candidateService(): CandidateService;

    abstract protected function candidateResource(Model $record): JsonResource;

    /** Whether the record is in a finalized state that must not be reopened. */
    abstract protected function candidateIsFinalized(mixed $record): bool;

    public function init(InitCandidateRequest $request): JsonResponse
    {
        $data = $request->validated();
        $data['mobile'] = MobileNumber::normalize($data['mobile']);

        $payload = Arr::only($data, ['first_name', 'last_name', 'email', 'mobile']);

        $existing = PendingVerification::query()
            ->where('type', $this->candidateType())
            ->where('mobile', $data['mobile'])
            ->whereNull('verified_at')
            ->latest()
            ->first();

        if ($existing) {
            $existing->update([
                'email' => $data['email'] ?? null,
                'payload' => $payload,
            ]);
        }

        $pending = $existing ?? PendingVerification::create([
            'type' => $this->candidateType(),
            'mobile' => $data['mobile'],
            'email' => $data['email'] ?? null,
            'payload' => $payload,
        ]);

        $status = $this->otpService->sendWithCooldown($pending, 'mobile', OtpContext::Register);

        if ($status === OtpSendStatus::Locked) {
            return $this->otpLockedResponse($pending, 'mobile', OtpContext::Register);
        }

        return response()->json([
            'data' => ['uuid' => $pending->uuid],
            'requires_otp' => true,
            'code_sent' => $status === OtpSendStatus::Sent,
            'expires_in' => $this->otpService->getExpiresIn($pending, 'mobile', OtpContext::Register),
            'message' => $status === OtpSendStatus::Sent
                ? $this->otpLang('otp_sent')
                : $this->otpLang('otp_already_sent'),
        ], $existing ? 200 : 201);
    }

    public function verifyInitOtp(VerifyInitOtpRequest $request): JsonResponse
    {
        $pending = PendingVerification::where('uuid', $request->validated('uuid'))->firstOrFail();

        if ($pending->isVerified()) {
            return response()->json(['message' => $this->otpLang('already_verified')], 422);
        }

        $status = $this->otpService->attemptVerification($pending, 'mobile', OtpContext::Register, $request->validated('otp'));

        if ($response = $this->respondToVerification($pending, 'mobile', OtpContext::Register, $status)) {
            return $response;
        }

        // Check for an existing record with this mobile.
        $model = $this->candidateModel();
        $existing = $model::where('mobile', $pending->mobile)->first();

        $finalized = $this->candidateIsFinalized($existing);

        $this->restoreDraftIfNeeded($existing, $finalized);
        $this->applyPendingContactUpdates($existing, $pending, $finalized);

        $record = $existing ?? $this->candidateService()->create($pending->payload);

        $record->markOtpVerified('mobile');

        $pending->delete();

        $token = $this->otpService->issueGrant($record, 'mobile', OtpContext::AccessProtected, GrantPurpose::Edit);

        // Bind the grant to the session so header-less browser requests
        // (<img>, embed) can serve documents via their cookie.
        $this->sessionGrants->remember($record->getOtpIdentifier(), $token);

        return response()->json([
            'data' => $this->candidateResource($record->fresh()),
            'access_token' => $token,
            'expires_in' => $this->otpService->getGrantExpiresIn(GrantPurpose::Edit),
            'message' => $existing ? $this->otpLang('verified') : $this->otpLang('created'),
        ]);
    }

    /**
     * The public contact-verification endpoints, shared by every candidate
     * controller: the record is always the one `candidateService()` resolves
     * from the uuid, so only the channel differs.
     */
    public function resendInitOtp(string $uuid): JsonResponse
    {
        $pending = PendingVerification::where('uuid', $uuid)->firstOrFail();

        if ($pending->isVerified()) {
            return response()->json(['message' => $this->otpLang('already_verified')], 422);
        }

        $status = $this->otpService->sendWithCooldown($pending, 'mobile', OtpContext::Register);

        return $this->respondToSend($pending, 'mobile', OtpContext::Register, $status);
    }

    public function sendMobileOtp(string $uuid, Request $request): JsonResponse
    {
        $record = $this->candidateService()->findByUuidOrFail($uuid);

        $data = $request->validate([
            'mobile' => ['nullable', 'string', 'max:15', ValidationRules::MOBILE_ACCEPTED],
        ]);

        $pendingMobile = isset($data['mobile']) ? MobileNumber::normalize($data['mobile']) : null;

        // Re-sending to the already-stored mobile is plain verification and
        // stays uuid-gated; binding a NEW mobile additionally requires an
        // edit grant, so a leaked uuid alone can never take the record over.
        $recipient = $pendingMobile ?? $record->mobile;

        if ($recipient === null) {
            return response()->json(['message' => $this->otpLang('mobile_missing')], 422);
        }

        $isChange = $pendingMobile !== null && $pendingMobile !== $record->mobile;

        if ($isChange) {
            $this->authorizeContactChange($request, $record);
        }

        $status = $this->otpService->sendWithCooldown($record, 'mobile', OtpContext::VerifyMobile, $recipient);

        if ($isChange && $status === OtpSendStatus::Sent) {
            $this->otpService->storePendingValue($record, 'mobile', OtpContext::VerifyMobile, $pendingMobile);
        }

        return $this->respondToSend($record, 'mobile', OtpContext::VerifyMobile, $status);
    }

    public function sendEmailOtp(string $uuid, Request $request): JsonResponse
    {
        $record = $this->candidateService()->findByUuidOrFail($uuid);

        $data = $request->validate([
            'email' => 'nullable|email|max:255',
        ]);

        $pendingEmail = $data['email'] ?? null;

        // Same rule as the mobile channel: verification of the stored
        // address is public (uuid-gated), but the OTP only ever travels to
        // the stored address unless an edit grant authorizes rebinding to a
        // new one. This keeps the company mail server from being usable as
        // a relay to arbitrary inboxes.
        $recipient = $pendingEmail ?? $record->email;

        if ($recipient === null) {
            return response()->json(['message' => $this->otpLang('email_missing')], 422);
        }

        $isChange = $pendingEmail !== null && $pendingEmail !== $record->email;

        if ($isChange) {
            $this->authorizeContactChange($request, $record);
        }

        $status = $this->otpService->sendWithCooldown($record, 'email', OtpContext::VerifyEmail, $recipient);

        if ($isChange && $status === OtpSendStatus::Sent) {
            $this->otpService->storePendingValue($record, 'email', OtpContext::VerifyEmail, $pendingEmail);
        }

        return $this->respondToSend($record, 'email', OtpContext::VerifyEmail, $status);
    }

    /**
     * A contact change (new mobile/email) must prove legitimate access to
     * the record: a valid X-Access-Token grant covering Edit. The wizard
     * always holds this grant after the init OTP verification, so the happy
     * path is unaffected — only bare-uuid callers are stopped.
     */
    private function authorizeContactChange(Request $request, Model $record): void
    {
        $config = $this->grantResolver->config($this->candidateType());

        $token = (string) $request->header('X-Access-Token', '');

        $allowed = $config !== null
            && $this->otpService->redeemGrant(
                $record,
                $config['channel'],
                OtpContext::AccessProtected,
                $token,
                GrantPurpose::Edit,
            );

        abort_unless($allowed, 401, __('grants.access_denied'));
    }

    public function verifyMobileOtp(VerifyOtpCodeRequest $request, string $uuid): JsonResponse
    {
        return $this->verifyContactOtp($request, $uuid, 'mobile');
    }

    public function verifyEmailOtp(VerifyOtpCodeRequest $request, string $uuid): JsonResponse
    {
        return $this->verifyContactOtp($request, $uuid, 'email');
    }

    private function verifyContactOtp(VerifyOtpCodeRequest $request, string $uuid, string $channel): JsonResponse
    {
        $record = $this->candidateService()->findByUuidOrFail($uuid);

        $context = $channel === 'mobile' ? OtpContext::VerifyMobile : OtpContext::VerifyEmail;

        $status = $this->otpService->attemptVerification($record, $channel, $context, $request->validated('otp'));

        if ($response = $this->respondToVerification($record, $channel, $context, $status)) {
            return $response;
        }

        // The verified value may differ from the stored one (the user edited
        // it on the send step) — only then is it written back.
        $pending = $this->otpService->pullPendingValue($record, $channel, $context);

        if ($pending !== null && $pending !== $record->{$channel}) {
            $record->update([$channel => $pending]);
        }

        return $this->otpVerifiedResponse($record, $channel);
    }

    private function restoreDraftIfNeeded(?Model $existing, bool $finalized): void
    {
        if ($existing !== null && ! $finalized && $existing->isSubmitted()) {
            $existing->update(['status' => 'draft']);
        }
    }

    private function applyPendingContactUpdates(?Model $existing, PendingVerification $pending, bool $finalized): void
    {
        if ($existing === null || $finalized) {
            return;
        }

        // For existing records only re-apply contact info so the user can
        // re-access after changing email/mobile. Names are set at creation
        // and edited inside the wizard, so they must not be overwritten here.
        // Finalized records must not be silently mutated at all.
        $updateData = Arr::only($pending->payload, ['email', 'mobile']);

        if ($updateData === []) {
            return;
        }

        // Reset verification if contact data changed.
        if (isset($updateData['email']) && $updateData['email'] !== null && $updateData['email'] !== $existing->email) {
            $updateData['email_verified_at'] = null;
        }
        if (isset($updateData['mobile']) && $updateData['mobile'] !== null && $updateData['mobile'] !== $existing->mobile) {
            $updateData['mobile_verified_at'] = null;
        }

        $existing->update($updateData);
    }
}
