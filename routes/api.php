<?php

use Illuminate\Support\Facades\Broadcast;
use Illuminate\Support\Facades\Route;

// Realtime broadcasting auth (Echo private channels): registers
// POST /api/broadcasting/auth under the api group. `statefulApi()` makes a
// same-origin request stateful, so the session cookie authenticates it and its
// CSRF token is enforced - Echo must send one or the auth POST answers 419.
// This Laravel version registers only /broadcasting/auth - no
// /broadcasting/connecting route.
Broadcast::routes(['middleware' => ['auth:sanctum']]);
require base_path('routes/channels.php');

require base_path('app/Domains/Auth/routes/api.php');
require base_path('app/Domains/Employee/routes/api.php');
require base_path('app/Domains/Document/routes/api.php');
require base_path('app/Domains/Authorization/routes/api.php');
require base_path('app/Domains/Questionnaire/routes/api.php');
require base_path('app/Domains/Cv/routes/api.php');
require base_path('app/Domains/Settings/routes/api.php');
require base_path('app/Domains/FormOptions/routes/api.php');
require base_path('app/Domains/Audit/routes/api.php');
require base_path('app/Domains/Import/routes/api.php');
require base_path('app/Domains/Notification/routes/api.php');
require base_path('app/Domains/Reporting/routes/api.php');
require base_path('app/Domains/BoardMeeting/routes/api.php');
require base_path('app/Domains/Templates/routes/api.php');
require base_path('app/Domains/Tagging/routes/api.php');
require base_path('app/Domains/Ai/routes/api.php');
