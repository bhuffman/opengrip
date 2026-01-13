export const siteConfig = {
  name: 'OpenGrip',
  repoUrl: import.meta.env.VITE_REPO_URL || 'https://github.com/opengrip/opengrip',
  docsLicense: 'CC BY 4.0',
  codeLicense: 'Apache-2.0',
}

export const buildMeta = {
  commit: __BUILD_COMMIT__,
  commitDate: __BUILD_COMMIT_DATE__,
  buildTime: __BUILD_TIME__,
}
