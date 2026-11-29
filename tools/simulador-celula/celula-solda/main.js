// Célula robotizada de solda MIG/MAG (projeto L.LIMA): página interativa para a aba Projetos do site.
import {runLive} from '../shared/live.js';
import modelo from '../shared/celula.bin.gz';
import logo from '../shared/llima-logo.webp';
import lf600 from '@fontsource/libre-franklin/files/libre-franklin-latin-600-normal.woff2';
import lf700 from '@fontsource/libre-franklin/files/libre-franklin-latin-700-normal.woff2';
import la400 from '@fontsource/lato/files/lato-latin-400-normal.woff2';
import la700 from '@fontsource/lato/files/lato-latin-700-normal.woff2';

const buf = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer;
const fonts = [['Libre Franklin', lf600, '600'], ['Libre Franklin', lf700, '700'], ['Lato', la400, '400'], ['Lato', la700, '700']];
document.title = 'Célula robotizada de solda MIG/MAG · L.LIMA';
Promise.all(fonts.map(([f, b, w]) => new FontFace(f, buf(b), {weight: w}).load().then((ff) => document.fonts.add(ff))))
  .catch(() => {})
  .then(() => runLive({modelo: modelo.startsWith('url:') ? modelo.slice(4) : 'data:application/gzip;base64,' + modelo, logo}));
