import { Loader } from "lucide-react";
import { Box } from "../components/index.js";

export function LoadingSpin() {
  return (
    <Box display="flex" justify="center" align="center" h="full">
      <Loader className="animate-spin" />
    </Box>
  );
}
