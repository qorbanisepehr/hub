import type { SectionFormApi } from "@/types/form-types";

import { FormPostalCodeField } from "@/components/forms/form-number-fields";
import { FormTextField, FormTextarea } from "@/components/forms/form-fields";
import { PlaceCascader } from "@/components/forms/place-cascader";
import { t } from "@/lib/i18n";
import { zodFieldValidators } from "@/lib/validation-helpers";
import { fieldSchemas } from "@/components/person-forms/schemas/contact-info.schema";

type AddressFormProps = {
    form: SectionFormApi;
    prefix: string;
    /**
     * `"full"` (default): province/city are province + city option selects
     * (place form options) plus the full address fields. `"simple"`: the same
     * province/city option selects with just neighborhood and postal code.
     */
    mode?: "full" | "simple";
};

export function AddressForm({ form, prefix, mode = "full" }: AddressFormProps) {
    if (mode === "simple") {
        return (
            <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <form.Field
                        name={`${prefix}.province`}
                        validators={zodFieldValidators(fieldSchemas.address_province)}
                    >
                        {(provinceField) => (
                            <form.Field
                                name={`${prefix}.city`}
                                validators={zodFieldValidators(fieldSchemas.address_city)}
                            >
                                {(cityField) => (
                                    <PlaceCascader
                                        provinceField={provinceField}
                                        cityField={cityField}
                                        label={t("forms.provinceCity")}
                                    />
                                )}
                            </form.Field>
                        )}
                    </form.Field>
                    <form.Field
                        name={`${prefix}.neighborhood`}
                        validators={zodFieldValidators(fieldSchemas.address_neighborhood)}
                    >
                        {(field) => <FormTextField field={field} label={t("forms.neighborhood")} />}
                    </form.Field>
                    <form.Field
                        name={`${prefix}.postal_code`}
                        validators={zodFieldValidators(fieldSchemas.address_postal_code)}
                    >
                        {(field) => <FormPostalCodeField field={field} label={t("forms.postalCode")} />}
                    </form.Field>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <form.Field
                    name={`${prefix}.postal_code`}
                    validators={zodFieldValidators(fieldSchemas.address_postal_code)}
                >
                    {(field) => <FormPostalCodeField field={field} label={t("forms.postalCode")} />}
                </form.Field>
                <form.Field
                    name={`${prefix}.province`}
                    validators={zodFieldValidators(fieldSchemas.address_province)}
                >
                    {(provinceField) => (
                        <form.Field
                            name={`${prefix}.city`}
                            validators={zodFieldValidators(fieldSchemas.address_city)}
                        >
                            {(cityField) => (
                                <PlaceCascader
                                    provinceField={provinceField}
                                    cityField={cityField}
                                    label={t("forms.provinceCity")}
                                />
                            )}
                        </form.Field>
                    )}
                </form.Field>
            </div>

            <form.Field
                name={`${prefix}.address`}
                validators={zodFieldValidators(fieldSchemas.address_address)}
            >
                {(field) => <FormTextarea field={field} label={t("forms.address")} />}
            </form.Field>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <form.Field
                    name={`${prefix}.neighborhood`}
                    validators={zodFieldValidators(fieldSchemas.address_neighborhood)}
                >
                    {(field) => <FormTextField field={field} label={t("forms.neighborhood")} />}
                </form.Field>
                <form.Field name={`${prefix}.plaque`}>
                    {(field) => <FormTextField field={field} label={t("forms.plate")} dir="ltr" />}
                </form.Field>
                <form.Field name={`${prefix}.floor`}>
                    {(field) => <FormTextField field={field} label={t("forms.floor")} dir="ltr" />}
                </form.Field>
                <form.Field name={`${prefix}.unit`}>
                    {(field) => <FormTextField field={field} label={t("forms.unit")} dir="ltr" />}
                </form.Field>
            </div>
        </div>
    );
}
