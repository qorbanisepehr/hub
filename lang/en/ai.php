<?php

return [
    'model_provider_mismatch' => 'The selected model does not belong to the selected provider.',
    'connection_failed' => 'Could not reach the AI provider.',
    'provider_exists' => 'A provider with this name already exists.',
    'header_name_invalid' => 'The header name may only contain letters, digits and ! # $ % & \' * + - . ^ _ ` | ~.',
    'provider_not_found' => 'That provider does not exist.',
    'model_not_found' => 'That model does not exist.',
    'agent_not_found' => 'That agent does not exist.',
    'model_already_registered' => 'That model is already registered for this provider.',
    'not_configured' => 'No active AI provider is configured.',
    'model_timed_out' => 'The model did not answer in time. The vocabulary was read in segments and was still too slow; choose a lighter model.',
    'rate_limited' => 'The AI provider is limiting our requests right now. Try again shortly.',
    'invalid_key' => 'The AI provider key is not valid. Check it in the AI settings.',
    'unavailable' => 'The AI provider is unavailable. Try again shortly.',
    'stream_failed' => 'The AI provider response was cut short. Try again.',
    'unsupported_capability' => 'The selected model cannot do this job. Choose another model in the AI settings.',
    'model_capability_mismatch' => 'Model ":model" does not have the capability this agent needs.',
];
