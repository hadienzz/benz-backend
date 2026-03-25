import app from "./app";
import { envConfig } from "./config/env.config";

app.listen(3001, () => {
  console.log(`Server is running on port ${3001}`);
});
