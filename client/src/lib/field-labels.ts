/**
 * Persian field labels for the "بررسی اعتبار" summary. Keyed by the tail
 * segment of the TanStack field name (e.g. `education.student_degree` → the
 * tail `student_degree`), so a single map serves both nested object paths and
 * repeater rows.
 */
import { t } from "@/lib/i18n";

const FIELD_LABELS: Record<string, string> = {
    // Identity / top-level
    first_name: t("employees.fieldLabels.firstName"),
    last_name: t("employees.fieldLabels.lastName"),
    email: t("employees.fieldLabels.email"),
    mobile: t("employees.fieldLabels.mobile"),
    gender: t("employees.fieldLabels.gender"),
    blood_group: t("employees.fieldLabels.bloodGroup"),
    birth_date: t("employees.fieldLabels.birthDate"),
    birth_place: t("employees.fieldLabels.birthPlace"),
    birth_certificate_number: t("employees.fieldLabels.birthCertificateNumber"),
    father_name: t("employees.fieldLabels.fatherName"),
    religion: t("employees.fieldLabels.religion"),
    marital_status: t("employees.fieldLabels.maritalStatus"),
    spouse_employment_status: t("employees.fieldLabels.spouseEmploymentStatus"),
    spouse_job: t("employees.fieldLabels.spouseJob"),
    military_status: t("employees.fieldLabels.militaryStatus"),
    id_number: t("employees.fieldLabels.idNumber"),
    first_name_en: t("employees.fieldLabels.firstNameEn"),
    last_name_en: t("employees.fieldLabels.lastNameEn"),
    dependents_count: t("employees.fieldLabels.dependentsCount"),
    children_count: t("employees.fieldLabels.childrenCount"),

    // Contact / address
    phone: t("employees.fieldLabels.phone"),
    emergency_phone: t("employees.fieldLabels.emergencyPhone"),
    postal_code: t("employees.fieldLabels.postalCode"),
    province: t("employees.fieldLabels.province"),
    city: t("employees.fieldLabels.city"),
    address: t("employees.fieldLabels.address"),
    plaque: t("employees.fieldLabels.plaque"),
    floor: t("employees.fieldLabels.floor"),
    unit: t("employees.fieldLabels.unit"),

    // Education
    education_records: t("employees.fieldLabels.educationRecords"),
    degree: t("employees.fieldLabels.degree"),
    field: t("employees.fieldLabels.field"),
    institution: t("employees.fieldLabels.institution"),
    location: t("employees.fieldLabels.location"),
    from: t("employees.fieldLabels.from"),
    to: t("employees.fieldLabels.to"),
    thesis_title: t("employees.fieldLabels.thesisTitle"),
    graduation_date: t("employees.fieldLabels.graduationDate"),
    gpa: t("employees.fieldLabels.gpa"),
    is_student: t("employees.fieldLabels.isStudent"),
    student_degree: t("employees.fieldLabels.studentDegree"),
    student_field: t("employees.fieldLabels.studentField"),
    student_university: t("employees.fieldLabels.studentUniversity"),
    student_country: t("employees.fieldLabels.studentCountry"),
    student_city: t("employees.fieldLabels.studentCity"),
    student_semester: t("employees.fieldLabels.studentSemester"),
    passed_units: t("employees.fieldLabels.passedUnits"),
    remaining_units: t("employees.fieldLabels.remainingUnits"),
    student_gpa: t("employees.fieldLabels.studentGpa"),
    study_start: t("employees.fieldLabels.studyStart"),
    expected_graduation: t("employees.fieldLabels.expectedGraduation"),
    thesis_submitted: t("employees.fieldLabels.thesisSubmitted"),
    student_thesis_title: t("employees.fieldLabels.studentThesisTitle"),
    free_days_per_week: t("employees.fieldLabels.freeDaysPerWeek"),
    education_description: t("employees.fieldLabels.educationDescription"),

    // Work experience
    work_experiences: t("employees.fieldLabels.workExperiences"),
    company: t("employees.fieldLabels.company"),
    position: t("employees.fieldLabels.position"),
    industry: t("employees.fieldLabels.industry"),
    contract_type: t("employees.fieldLabels.contractType"),
    last_salary: t("employees.fieldLabels.lastSalary"),
    leave_reason: t("employees.fieldLabels.leaveReason"),
    manager_name: t("employees.fieldLabels.managerName"),
    achievements: t("employees.fieldLabels.achievements"),
    allow_contact_previous_managers: t("employees.fieldLabels.allowContactPreviousManagers"),
    contact_restriction_description: t("employees.fieldLabels.contactRestrictionDescription"),

    // Skills
    languages: t("employees.fieldLabels.languages"),
    language: t("employees.fieldLabels.language"),
    reading: t("employees.fieldLabels.reading"),
    writing: t("employees.fieldLabels.writing"),
    speaking: t("employees.fieldLabels.speaking"),
    comprehension: t("employees.fieldLabels.comprehension"),
    software_skills: t("employees.fieldLabels.softwareSkills"),
    specialized: t("employees.fieldLabels.specialized"),
    general: t("employees.fieldLabels.general"),
    name: t("employees.fieldLabels.name"),
    level: t("employees.fieldLabels.level"),
    certificates: t("employees.fieldLabels.certificates"),
    title: t("employees.fieldLabels.title"),
    expire_at: t("employees.fieldLabels.expireAt"),
    special_skills: t("employees.fieldLabels.specialSkills"),
    value: t("employees.fieldLabels.value"),

    // Training
    training_courses: t("employees.fieldLabels.trainingCourses"),
    course_name: t("employees.fieldLabels.courseName"),
    duration: t("employees.fieldLabels.duration"),
    held_at: t("employees.fieldLabels.heldAt"),
    certificate: t("employees.fieldLabels.certificate"),
    researches: t("employees.fieldLabels.researches"),
    professional_memberships: t("employees.fieldLabels.professionalMemberships"),

    // Additional info
    has_chronic_disease: t("employees.fieldLabels.hasChronicDisease"),
    chronic_disease_description: t("employees.fieldLabels.chronicDiseaseDescription"),
    has_major_surgery: t("employees.fieldLabels.hasMajorSurgery"),
    major_surgery_description: t("employees.fieldLabels.majorSurgeryDescription"),
    has_disability: t("employees.fieldLabels.hasDisability"),
    disability_description: t("employees.fieldLabels.disabilityDescription"),
    can_travel: t("employees.fieldLabels.canTravel"),
    travel_description: t("employees.fieldLabels.travelDescription"),
    has_criminal_record: t("employees.fieldLabels.hasCriminalRecord"),
    criminal_record_description: t("employees.fieldLabels.criminalRecordDescription"),
    reason_for_joining: t("employees.fieldLabels.reasonForJoining"),
    company_introduction_method: t("employees.fieldLabels.companyIntroductionMethod"),
    hobbies: t("employees.fieldLabels.hobbies"),
    references: t("employees.fieldLabels.references"),
    full_name: t("employees.fieldLabels.fullName"),
    relationship: t("employees.fieldLabels.relationship"),
    workplace_phone: t("employees.fieldLabels.workplacePhone"),
    strengths_and_improvements: t("employees.fieldLabels.strengthsAndImprovements"),

    // Job request
    employment_type: t("employees.fieldLabels.employmentType"),
    expected_monthly_salary: t("employees.fieldLabels.expectedMonthlySalary"),
    minimum_hours_per_month: t("employees.fieldLabels.minimumHoursPerMonth"),
    expected_hourly_salary: t("employees.fieldLabels.expectedHourlySalary"),
    submitted_resume_before: t("employees.fieldLabels.submittedResumeBefore"),
    interviewed_before: t("employees.fieldLabels.interviewedBefore"),
    other_information: t("employees.fieldLabels.otherInformation"),
    accept_information: t("employees.fieldLabels.acceptInformation"),
    preferred_workplace: t("employees.fieldLabels.preferredWorkplace"),
    job_priority_1: t("employees.fieldLabels.jobPriority1"),
    job_priority_2: t("employees.fieldLabels.jobPriority2"),
    currently_employed: t("employees.fieldLabels.currentlyEmployed"),
    available_start_date: t("employees.fieldLabels.availableStartDate"),

    // Military service
    status: t("employees.fieldLabels.status"),
    organization: t("employees.fieldLabels.organization"),
    reason: t("employees.fieldLabels.reason"),
};

/**
 * Human-readable reference for a field error. Adds the record row number for
 * repeater paths (e.g. `education.education_records.1.degree` → «مدرک (ردیف
 * ۲)») and falls back to the raw tail when no Persian label is known.
 */
export function describeField(fieldName: string): string {
    const segments = fieldName.split(".");
    const tail = segments[segments.length - 1] ?? fieldName;
    const recordSegment = segments.find((segment) => /^\d+$/.test(segment));
    const label = FIELD_LABELS[tail] ?? tail;

    if (recordSegment !== undefined) {
        const row = (Number(recordSegment) + 1).toLocaleString("fa-IR");
        return t("validation.repeaterRow", { label, row });
    }
    return label;
}
