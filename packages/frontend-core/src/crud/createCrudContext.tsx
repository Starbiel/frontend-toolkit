import { createContext, useContext, useState } from "react";
import type { ReactNode } from "react";

export interface CrudContextType<T> {
  isFormOpen: boolean;
  isDeleteDialogOpen: boolean;
  isDetailViewOpen: boolean;
  selectedItem: T | undefined;
  handleCreate: () => void;
  handleEdit: (item: T) => void;
  handleDelete: (item: T) => void;
  handleClose: () => void;
  handleDetailView: (item: T) => void;
}

export function createCrudContext<T>(contextName: string) {
  const Context = createContext<CrudContextType<T> | null>(null);

  function Provider({ children }: { children: ReactNode }) {
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
    const [isDetailViewOpen, setIsDetailViewOpen] = useState(false);
    const [selectedItem, setSelectedItem] = useState<T>();

    const value: CrudContextType<T> = {
      isFormOpen,
      isDeleteDialogOpen,
      isDetailViewOpen,
      selectedItem,
      handleCreate() {
        setSelectedItem(undefined);
        setIsFormOpen(true);
      },
      handleEdit(item) {
        setSelectedItem(item);
        setIsFormOpen(true);
      },
      handleDelete(item) {
        setSelectedItem(item);
        setIsDeleteDialogOpen(true);
      },
      handleClose() {
        setSelectedItem(undefined);
        setIsFormOpen(false);
        setIsDeleteDialogOpen(false);
        setIsDetailViewOpen(false);
      },
      handleDetailView(item) {
        setSelectedItem(item);
        setIsDetailViewOpen(true);
      },
    };

    return <Context.Provider value={value}>{children}</Context.Provider>;
  }

  function useCrudContext() {
    const context = useContext(Context);
    if (!context) throw new Error(`O CRUD de ${contextName} requer seu Provider.`);
    return context;
  }

  return [Provider, useCrudContext] as const;
}
