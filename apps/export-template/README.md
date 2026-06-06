# Summon Export Template

Devin copies this directory into `generated/<app-slug>`, reads the validated
`AppSpec` URL supplied in its session prompt, and converts the declarative
runtime into maintainable React Native source.

Required completion checks:

1. Implement the primary workflow as normal React Native components.
2. Preserve the generated theme and product DNA.
3. Run type checking and workflow tests.
4. Verify on Limrun when `LIM_API_KEY` is available.
5. Open a pull request and return Devin structured output.
