import http from 'node:http';
import handler from './server.mjs';
http.createServer(handler).listen(Number(process.env.PORT || 8080), '0.0.0.0');
