<?php

namespace App\Contracts;

use Illuminate\Database\Eloquent\Model;

/**
 * The candidate entry point a section domain publishes for the shared
 * `InitiatesCandidate` flow: create a draft from the pending verification
 * payload, or resolve an existing record by uuid.
 *
 * Cv and Questionnaire both implement it, so the trait never has to know
 * which record it is feeding.
 */
interface CandidateService
{
    /**
     * @param  array<string, mixed>  $baseData
     */
    public function create(array $baseData): Model&OtpVerifiable;

    public function findByUuidOrFail(string $uuid): Model&OtpVerifiable;
}
