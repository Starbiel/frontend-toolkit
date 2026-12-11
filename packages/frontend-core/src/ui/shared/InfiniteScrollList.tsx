import { useEffect, useRef, type ReactNode } from "react";
import { InboxIcon, type LucideIcon } from "lucide-react";
import { Box, Typography } from "../components/index.js";
import { cn } from "../internal/cn.js";

type InfiniteScrollListProps<T> = {
  items: T[];
  getItemKey: (item: T) => string;
  renderItem: (item: T) => ReactNode;
  /**
   * Cabeçalho fixo da lista (filtros/busca). Fica fora das áreas que trocam
   * entre skeleton/vazio/lista, então permanece montado enquanto o usuário
   * filtra — se ele desmontasse, o texto digitado seria perdido a cada
   * request.
   */
  renderFilter?: () => ReactNode;
  /** Primeiro carregamento — exibe skeletons de card. */
  isLoading: boolean;
  isFetchingNextPage: boolean;
  hasNextPage: boolean;
  fetchNextPage: () => void;
  enabled?: boolean;
  emptyIcon?: LucideIcon;
  emptyTitle?: string;
  emptyDescription?: string;
  loadingMoreLabel?: string;
  endLabel?: string;
  className?: string;
};

/**
 * InfiniteScrollList - Lista genérica com scroll infinito para a visão mobile
 * das páginas de listagem. Encapsula o IntersectionObserver, os estados de
 * loading/empty/fim de lista e o skeleton inicial, para não duplicar essa
 * lógica em cada feature.
 *
 * @example
 * <InfiniteScrollList
 *   items={trucks}
 *   getItemKey={(t) => t.id}
 *   renderItem={(t) => <TruckCard truck={t} onOpen={...} onDelete={...} />}
 *  renderFilter={() => <TruckFilter />}
 *   isLoading={infinite.isLoading}
 *   isFetchingNextPage={infinite.isFetchingNextPage}
 *   hasNextPage={!!infinite.hasNextPage}
 *   fetchNextPage={infinite.fetchNextPage}
 *   enabled={isMobile}
 *   emptyTitle="Nenhum caminhão encontrado"
 * />
 */
export function InfiniteScrollList<T>({
  items,
  getItemKey,
  renderItem,
  renderFilter,
  isLoading,
  isFetchingNextPage,
  hasNextPage,
  fetchNextPage,
  enabled = true,
  emptyIcon: EmptyIcon = InboxIcon,
  emptyTitle = "Nenhum registro encontrado",
  emptyDescription,
  loadingMoreLabel = "Carregando mais itens...",
  endLabel = "Você chegou ao final da lista.",
  className,
}: InfiniteScrollListProps<T>) {
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const target = loadMoreRef.current;
    if (!target) return;
    if (!enabled) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (!entry?.isIntersecting) return;
        if (isLoading || isFetchingNextPage) return;
        if (!hasNextPage) return;

        fetchNextPage();
      },
      { root: null, rootMargin: "200px 0px", threshold: 0 },
    );

    observer.observe(target);

    return () => observer.disconnect();
  }, [enabled, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading]);

  // O corpo troca entre skeleton/vazio/lista, mas sempre no mesmo lugar da
  // árvore, logo abaixo do filtro — que por isso nunca é remontado.
  const body = () => {
    if (isLoading) {
      return (
        <Box className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Box
              key={`infinite-skeleton-${i}`}
              className="h-40 rounded-xl bg-surface-raised animate-pulse border border-border"
            />
          ))}
        </Box>
      );
    }

    if (items.length === 0) {
      return (
        <Box className="flex flex-col items-center justify-center py-20 text-center">
          <Box className="flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4">
            <EmptyIcon size={28} className="text-primary" />
          </Box>
          <Typography className="text-lg font-semibold mb-1">
            {emptyTitle}
          </Typography>
          {emptyDescription && (
            <Typography variant="body-sm" className="text-muted-foreground">
              {emptyDescription}
            </Typography>
          )}
        </Box>
      );
    }

    return (
      <Box className="space-y-3">
        {items.map((item) => (
          <div key={getItemKey(item)}>{renderItem(item)}</div>
        ))}

        <div ref={loadMoreRef} className="h-1" />

        {isFetchingNextPage && (
          <Box className="py-2 text-center">
            <Typography variant="body-sm" color="muted">
              {loadingMoreLabel}
            </Typography>
          </Box>
        )}

        {!hasNextPage && (
          <Box className="py-2 text-center">
            <Typography variant="body-sm" color="muted">
              {endLabel}
            </Typography>
          </Box>
        )}
      </Box>
    );
  };

  return (
    <Box className={cn("space-y-3", className)}>
      {renderFilter && renderFilter()}
      {body()}
    </Box>
  );
}
