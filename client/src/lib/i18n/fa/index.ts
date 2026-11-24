import { common } from "./common";
import { a11y } from "./a11y";
import { theme } from "./theme";
import { palette } from "./palette";
import { viewer } from "./viewer";
import { datePicker } from "./date-picker";
import { colorPicker } from "./color-picker";
import { dataTable } from "./data-table";
import { errors } from "./errors";
import { uploads } from "./uploads";
import { share } from "./share";
import { exportSection } from "./export";
import { access } from "./access";
import { userMenu } from "./user-menu";
import { unsavedChanges } from "./unsaved-changes";
import { searchSelect } from "./search-select";
import { breadcrumbs } from "./breadcrumbs";
import { tabTitle } from "./tab-title";
import { validation } from "./validation";
import { forms } from "./forms";
import { employees } from "./employees";
import { questionnaire } from "./questionnaire";
import { cv } from "./cv";
import { boardMeetings } from "./board-meetings";
import { rbac } from "./rbac";
import { documents } from "./documents";
import { imports } from "./imports";
import { reporting } from "./reporting";
import { notifications } from "./notifications";
import { dashboard } from "./dashboard";
import { home } from "./home";
import { ai } from "./ai";
import { settings } from "./settings";
import { formOptions } from "./form-options";
import { tags } from "./tags";
import { audit } from "./audit";
import { auth } from "./auth";

/**
 * The Persian UI dictionary — the single home for every string the shared
 * app chrome can render, so wording lives in data instead of scattered
 * across component trees.
 *
 * Rules of the house:
 * - Leaves are strings (or `{param}` templates resolved by `t()`); anything
 *   a component computes from runtime values stays a function-valued label
 *   next to its component (see `filter-labels-fa.ts` for the reui contract).
 * - Sections mirror ownership: `common` is any-feature vocabulary, the rest
 *   map to the shared stack that renders them.
 * - Feature-owned copy stays in the feature until its migration round; this
 *   file grows by moving strings in, never by adding unused ones.
 */
export const fa = {
    common,
    a11y,
    theme,
    palette,
    viewer,
    datePicker,
    colorPicker,
    dataTable,
    errors,
    uploads,
    share,
    export: exportSection,
    access,
    userMenu,
    unsavedChanges,
    searchSelect,
    breadcrumbs,
    tabTitle,
    validation,
    forms,
    employees,
    questionnaire,
    cv,
    boardMeetings,
    rbac,
    documents,
    imports,
    reporting,
    notifications,
    dashboard,
    home,
    ai,
    settings,
    formOptions,
    tags,
    audit,
    auth,
} as const;

export type Dictionary = typeof fa;
