# Create Frontend Toolkit

A command-line tool for scaffolding frontend applications
using the Starbiel Frontend Toolkit.

## Requirements

- Node.js 22.12+ in the 22.x series, or Node.js 24+
- PNPM
- Git (optional)
- Access to Starbiel's private GitHub Packages registry

## Registry configuration

Configure your user-level `.npmrc`:

```ini
@starbiel:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${GITHUB_PACKAGES_TOKEN}
```

Provide `GITHUB_PACKAGES_TOKEN` through your environment
using a classic GitHub personal access token with
`read:packages` permission.

Never commit authentication tokens to a repository.

## Usage

Once the package has been published:

```bash
pnpm create @starbiel/frontend-toolkit@latest
```

Non-interactive usage:

```bash
pnpm create @starbiel/frontend-toolkit@latest my-app
```

Create a project without the example feature:

```bash
pnpm create @starbiel/frontend-toolkit@latest my-app --no-example
```

Create and configure a complete project:

```bash
pnpm create @starbiel/frontend-toolkit@latest my-app --no-example --git --install
```

## Options

| Option         | Description                  | Default  |
| -------------- | ---------------------------- | -------- |
| --template, -t | Project template             | react-ts |
| --example      | Include example feature      | true     |
| --no-example   | Exclude example feature      |          |
| --git          | Initialize a Git repository  | true     |
| --no-git       | Skip Git initialization      |          |
| --install      | Install dependencies         | false    |
| --no-install   | Skip dependency installation |          |
| --help, -h     | Display help                 |          |

## Available templates

### react-ts

- React
- TypeScript
- Vite
- Tailwind CSS
- TanStack Query
- React Router
- Zod
- React Toastify
- Vitest
- @starbiel/frontend-core

## Development

After generating a project:

```bash
cd my-app
pnpm install
pnpm dev
```

If dependencies were installed during scaffolding,
run `pnpm dev` directly.

## Error handling

Existing destination directories are never overwritten.

If dependency installation or Git initialization fails,
the generated project files are preserved.

Fix the reported problem and complete the remaining
setup manually.

Automatic dependency installation inside an existing
parent PNPM workspace is not supported.
