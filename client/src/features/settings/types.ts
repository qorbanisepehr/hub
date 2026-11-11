export type BrandingSettings = {
    name: string;
    sub_name: string;
    logo_url: string | null;
    logotype_url: string | null;
    favicon_url: string | null;
    og_image_url: string | null;
    logo_is_svg: boolean;
    logotype_is_svg: boolean;
    primary_color: string;
    secondary_color: string;
    version: number;
};

export type UpdateBrandingData = {
    name: string;
    sub_name: string;
    primary_color: string;
    secondary_color: string;
};
