export const BLOCKS = [
  {
    id: 'finanzas',
    name: 'Finanzas y Rentabilidad',
    focus: 'Enfocado en la salud económica, flujo de caja y márgenes del despacho.',
    examples: [
      'Definir margen mínimo por m² proyectado',
      'Separar cuentas personales de las del estudio',
      'Crear fondo de reserva para 6 meses de operación',
    ],
  },
  {
    id: 'negocio',
    name: 'Desarrollo de Negocio',
    focus: 'Enfocado en la captación constante de clientes y nuevos mercados.',
    examples: [
      'Identificar 3 nichos rentables (ej. boutique, residencial vertical)',
      'Estandarizar propuesta de honorarios',
      'Definir meta trimestral de proyectos firmados',
    ],
  },
  {
    id: 'talento',
    name: 'Talento y Cultura',
    focus: 'Enfocado en el equipo, liderazgo y ambiente de trabajo.',
    examples: [
      'Documentar roles y responsabilidades',
      'Establecer esquema de evaluación trimestral',
      'Crear ritual semanal de revisión creativa',
    ],
  },
  {
    id: 'operaciones',
    name: 'Operaciones y Procesos',
    focus: 'Enfocado en la eficiencia interna para no depender de la improvisación.',
    examples: [
      'Crear checklist de entrega por fase',
      'Estandarizar nomenclatura de archivos y carpetas',
      'Definir SLA de respuesta a clientes',
    ],
  },
  {
    id: 'innovacion',
    name: 'Innovación y Tecnología',
    focus: 'Enfocado en herramientas y metodologías que multipliquen la productividad.',
    examples: [
      'Migrar flujo de trabajo a BIM',
      'Integrar automatizaciones o IA en renders y memorias',
      'Actualizar librería de bloques y detalles constructivos',
    ],
  },
  {
    id: 'marketing',
    name: 'Marketing y Marca',
    focus: 'Enfocado en posicionamiento, portafolio y visibilidad digital.',
    examples: [
      'Publicar un caso de estudio mensual con proceso y resultado',
      'Optimizar embudo de Instagram/YouTube hacia formulario',
      'Documentar visualmente las obras en proceso',
    ],
  },
  {
    id: 'alianzas',
    name: 'Alianzas Estratégicas',
    focus: 'Enfocado en redes de colaboración que generen volumen o calidad.',
    examples: [
      'Cerrar convenio con 2 constructoras de confianza',
      'Mantener red de ingenierías externas (estructural, MEP)',
      'Colaborar con desarrolladores o brokers inmobiliarios',
    ],
  },
  {
    id: 'calidad',
    name: 'Calidad del Servicio',
    focus: 'Enfocado en la experiencia del cliente y la excelencia arquitectónica.',
    examples: [
      'Implementar encuesta de cierre al entregar obra',
      'Ofrecer visita de seguimiento post-entrega',
      'Auditar desviaciones de presupuesto y tiempo',
    ],
  },
] as const

export type Block = (typeof BLOCKS)[number]
export type BlockId = Block['id']
