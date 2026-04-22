import { Router } from 'express';
import swaggerUi from 'swagger-ui-express';
import { swaggerSpec } from './swagger';

export const swaggerRouter = Router();

const swaggerUiOptions: swaggerUi.SwaggerUiOptions = {
  customCss: `
    .topbar { display: none; }
    .swagger-ui .info hgroup.main { margin: 0; }
    .swagger-ui .info .title { font-size: 2rem; }
    .swagger-ui .scheme-container { background: transparent; padding: 0; box-shadow: none; }
    .swagger-ui .opblock.opblock-post .opblock-summary-method { background: #49cc90; }
    .swagger-ui .opblock.opblock-get .opblock-summary-method { background: #61affe; }
    .swagger-ui .opblock.opblock-patch .opblock-summary-method { background: #50e3c2; }
    .swagger-ui .opblock.opblock-delete .opblock-summary-method { background: #f93e3e; }
  `,
  customSiteTitle: 'HRM API Docs',
  customfavIcon: 'https://fastapi.tiangolo.com/img/favicon.png',
  swaggerOptions: {
    persistAuthorization: true,   // giữ token khi F5
    displayRequestDuration: true,
    filter: true,
    tagsSorter: 'alpha',
  },
};

swaggerRouter.use('/', swaggerUi.serve);
swaggerRouter.get('/', swaggerUi.setup(swaggerSpec, swaggerUiOptions));
swaggerRouter.get('/json', (_req, res) => res.json(swaggerSpec));
swaggerRouter.get('/yaml', (_req, res) => {
  // Simple YAML for download — use js-yaml if you need full conversion
  res.setHeader('Content-Type', 'text/yaml');
  res.setHeader('Content-Disposition', 'attachment; filename="hrm-api.yaml"');
  res.send(`# HRM API - download as JSON from /docs/json for full spec\n`);
});