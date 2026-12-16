/**
 * Run `build` or `dev` with `SKIP_ENV_VALIDATION` to skip env validation. This is especially useful
 * for Docker builds.
 */
await import("./src/env.js");

/** @type {import("next").NextConfig} */
const config = {
    output: "standalone",
    experimental: {
        serverComponentsExternalPackages: ["pdfkit", "exceljs", "mysql2"],
        outputFileTracingIncludes: {
            "/api/export/periodic-production-detail-pdf": [
                "./node_modules/pdfkit/js/standard-fonts/**/*"
            ]
        }
    },
    eslint: {
        ignoreDuringBuilds: true
    },
    typescript: {
        ignoreBuildErrors: true
    }
};
export default config;
