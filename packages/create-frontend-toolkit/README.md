# Create Frontend Toolkit

A command-line tool for scaffolding frontend applications
using the Starbiel Frontend Toolkit.

## Requirements

- Node.js 22.12+ in the 22.x series, or Node.js 24+
- PNPM
- Git (optional)

The CLI and its generated project dependencies are available through the public npm registry. Install them with your default registry settings.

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

## License

The CLI and its bundled template are distributed under the MIT License. Generated projects include the template's `LICENSE` file.
