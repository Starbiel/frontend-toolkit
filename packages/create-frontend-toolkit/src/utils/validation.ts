export function validateProjectName(name: string): string | undefined {
  if (!name.trim()) {
    return "Project name is required.";
  }

  if (name.length > 100) {
    return "Project name is too long.";
  }

  const pattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

  if (!pattern.test(name)) {
    return "Use lowercase letters, numbers and hyphens.";
  }

  const reservedNames = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i;

  if (reservedNames.test(name)) {
    return "This project name is reserved.";
  }

  return undefined;
}
