import { Alert, Box, Button, Typography } from "../components/index.js";

export function QueryFeedback({ isError, isFetching, hasData, retry }: {
  isError: boolean;
  isFetching: boolean;
  hasData: boolean;
  retry: () => unknown;
}) {
  if (isError) return (
    <Box my={12}>
      <Alert variant="destructive" title="Não foi possível atualizar os dados">{hasData
        ? "Os dados exibidos são da última consulta. Tente novamente para obter os valores atuais."
        : "A consulta falhou. Tente novamente para carregar os dados."}</Alert>
      <Button type="button" variant="outline" onClick={() => void retry()} disabled={isFetching}>Tentar novamente</Button>
    </Box>
  );
  if (isFetching && hasData) return <Typography role="status" className="text-muted-foreground my-3">Atualizando dados...</Typography>;
  return null;
}
