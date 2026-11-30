import 'dotenv/config';
import { createApp } from './src/app.js';

const PORT = Number(process.env.PORT) || 3000;
const { app, firebaseContext } = createApp();

app.listen(PORT, () => {
  console.log(`ShareCycle berjalan di http://localhost:${PORT}`);
  console.log(`Mod pangkalan data: ${firebaseContext.mode} (${firebaseContext.reason})`);
});
