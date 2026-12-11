import { createContext, useCallback, useContext, useState } from "react";
import type { Dispatch, ReactNode, SetStateAction } from "react";
import type { ZodType } from "zod";
import { extractFieldErrors } from "./validation.js";

export type FormErrors<T> = Partial<Record<keyof T, string>>;

export interface FormContextType<T> {
  formData: Partial<T>;
  formErrors: FormErrors<T>;
  isEditing: boolean;
  isDirty: boolean;
  setFormData: Dispatch<SetStateAction<Partial<T>>>;
  setFormErrors: Dispatch<SetStateAction<FormErrors<T>>>;
  handleChange: <K extends keyof T>(field: K, value: T[K]) => void;
  resetForm: () => void;
  validate: (schema: ZodType) => boolean;
}

export function createFormContext<T>(contextName: string, defaultValues: Partial<T> = {}) {
  const Context = createContext<FormContextType<T> | null>(null);

  function Provider({ children, initialValues }: { children: ReactNode; initialValues?: Partial<T> }) {
    const resolvedInitialValues = initialValues ?? defaultValues;
    const [formData, setFormData] = useState(resolvedInitialValues);
    const [formErrors, setFormErrors] = useState<FormErrors<T>>({});
    const [isDirty, setIsDirty] = useState(false);

    const handleChange = useCallback(<K extends keyof T,>(field: K, value: T[K]) => {
      setFormData((current) => ({ ...current, [field]: value }));
      setIsDirty(true);
      setFormErrors((current) => {
        if (!Object.hasOwn(current, field)) return current;
        const next = { ...current };
        delete next[field];
        return next;
      });
    }, []);

    const resetForm = useCallback(() => {
      setFormData(resolvedInitialValues);
      setFormErrors({});
      setIsDirty(false);
    }, [resolvedInitialValues]);

    const validate = useCallback((schema: ZodType) => {
      const result = schema.safeParse(formData);
      setFormErrors(result.success ? {} : extractFieldErrors(result.error) as FormErrors<T>);
      return result.success;
    }, [formData]);

    return (
      <Context.Provider value={{
        formData,
        formErrors,
        isDirty,
        isEditing: initialValues !== undefined,
        setFormData,
        setFormErrors,
        handleChange,
        resetForm,
        validate,
      }}>
        {children}
      </Context.Provider>
    );
  }

  function useFormContext() {
    const context = useContext(Context);
    if (!context) throw new Error(`O formulário de ${contextName} requer seu Provider.`);
    return context;
  }

  return [Provider, useFormContext] as const;
}
