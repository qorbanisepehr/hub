<?php

return [
    'not_found' => 'Record not found.',
    'permission_denied' => 'You do not have permission to perform this action.',
    'too_many_attempts' => 'Too many attempts. Please try again later.',
    'external_system_unavailable' => 'The external system is currently unavailable. Please try again later.',
    'validation' => [
        'min_age' => 'You must be at least 18 years old.',
        'work_date_order' => 'The end date cannot be before the start date.',
        'education_date_order' => 'The end date cannot be before the education start date.',
        'report_date_format' => 'The date format is not recognized. Use YYYY/MM/DD (Jalali or Gregorian).',
        'report_date_order' => 'The end date cannot be before the start date.',
        'report_range_too_long' => 'The report window cannot exceed :days days.',
        'unsupported_format' => 'That export format is not supported.',
        'invalid_svg' => 'The SVG file is not valid or contains unsupported elements.',
        'theme_radius' => 'The border radius must be between 0 and 2rem (or 0 and 32px).',
    ],
];
