module.exports = {
  env: {
    browser: true,
    es2021: true,
    node: true
  },
  extends: [
    'eslint:recommended',
    'plugin:@typescript-eslint/recommended'
  ],
  parser: '@typescript-eslint/parser',
  parserOptions: {
    ecmaVersion: 'latest',
    sourceType: 'module'
  },
  plugins: [
    '@typescript-eslint',
    '@firebase/eslint-plugin-security-rules'
  ],
  rules: {
    // any extra rules
  },
  overrides: [
    {
      files: ['*.rules'],
      plugins: ['@firebase/security-rules'],
      extends: ['plugin:@firebase/security-rules/recommended']
    }
  ]
}
