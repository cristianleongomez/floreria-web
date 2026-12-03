/* ============================================================
   FRESCURA Y STOCK (FIFO) · Tipos y esquemas
   El proyecto no compila: los tipos van en JSDoc (el editor los lee) y los
   esquemas JSON se validan en fifoStorageService.js. Sirven también como
   contrato para una API REST o una base de datos.
   ============================================================ */

/** @typedef {'flores_corte'|'follaje'|'arreglos_vitrina'|'insumos_perecederos'} LotCategory */
/** @typedef {'cuarto_frio'|'vitrina_principal'|'bodega'} LotLocation */
/** @typedef {'active'|'depleted'|'expired'} LotStatus */
/** @typedef {'sale_fifo'|'waste_wilted'|'adjustment'} MovementType */
/** @typedef {'vencido'|'critico'|'atencion'|'fresco'|'agotado'} FreshnessLevel */

/**
 * @typedef {Object} ProductLot
 * @property {string} id               UUID
 * @property {string} sku              Identifica el producto, ej. "ROS-ROJ-01"
 * @property {string} productName
 * @property {LotCategory} category
 * @property {LotLocation} location
 * @property {number} initialQuantity
 * @property {number} currentQuantity
 * @property {number} unitCost         Costo unitario en COP
 * @property {string} entryDate        ISO 8601
 * @property {number} shelfLifeDays
 * @property {string} expirationDate   ISO 8601 = entryDate + shelfLifeDays
 * @property {LotStatus} status
 */

/**
 * @typedef {Object} StockMovement
 * @property {string} id               UUID
 * @property {string} lotId            ProductLot.id
 * @property {string} productName
 * @property {MovementType} type
 * @property {number} quantity         Positiva en ventas y mermas; con signo en ajustes
 * @property {number} financialImpact  COP al costo: + venta/uso, − merma, ajuste con signo
 * @property {string} [reason]
 * @property {string} createdAt        ISO 8601
 */

/**
 * @typedef {Object} LotFilters
 * @property {string} [text]                 Busca en SKU y nombre
 * @property {LotCategory|''} [category]
 * @property {LotLocation|''} [location]
 * @property {FreshnessLevel|''} [freshness]
 * @property {boolean} [includeDepleted]
 */

/**
 * @typedef {Object} MovementFilters
 * @property {'today'|'all'} [range]
 * @property {MovementType|''} [type]
 */

/**
 * @typedef {Object} DispatchRequest
 * @property {'fifo'|'lot'} mode       Automático por SKU o por un lote concreto
 * @property {string} [sku]            Requerido en modo "fifo"
 * @property {string} [lotId]          Requerido en modo "lot"
 * @property {'sale_fifo'|'waste_wilted'} type
 * @property {number} quantity
 * @property {string} [reason]
 */

(function(){
  "use strict";

  const CATEGORIES = {flores_corte:"Flores de corte", follaje:"Follaje", arreglos_vitrina:"Arreglos de vitrina", insumos_perecederos:"Insumos perecederos"};
  const LOCATIONS = {cuarto_frio:"Cuarto frío", vitrina_principal:"Vitrina principal", bodega:"Bodega"};
  const STATUSES = {active:"Activo", depleted:"Agotado", expired:"Vencido"};
  const MOVEMENT_TYPES = {sale_fifo:"Venta / uso FIFO", waste_wilted:"Merma por marchitamiento", adjustment:"Ajuste"};
  /* Vida útil sugerida al registrar un lote (editable en el formulario) */
  const DEFAULT_SHELF_LIFE = {flores_corte:7, follaje:10, arreglos_vitrina:4, insumos_perecederos:30};

  const str = {type:"string", minLength:1};
  const oneOf = o => ({type:"string", enum:Object.keys(o)});
  const SCHEMAS = {
    ProductLot: {
      type:"object", additionalProperties:false,
      required:["id","sku","productName","category","location","initialQuantity","currentQuantity","unitCost","entryDate","shelfLifeDays","expirationDate","status"],
      properties:{
        id:str, sku:str, productName:str, category:oneOf(CATEGORIES), location:oneOf(LOCATIONS),
        initialQuantity:{type:"integer", minimum:1}, currentQuantity:{type:"integer", minimum:0}, unitCost:{type:"number", minimum:0},
        entryDate:{type:"string", format:"date-time"}, shelfLifeDays:{type:"integer", minimum:1, maximum:365},
        expirationDate:{type:"string", format:"date-time"}, status:oneOf(STATUSES)
      }
    },
    StockMovement: {
      type:"object", additionalProperties:false,
      required:["id","lotId","productName","type","quantity","financialImpact","createdAt"],
      properties:{
        id:str, lotId:str, productName:str, type:oneOf(MOVEMENT_TYPES), quantity:{type:"integer"},
        financialImpact:{type:"number"}, reason:{type:"string"}, createdAt:{type:"string", format:"date-time"}
      }
    }
  };

  window.FifoTypes = Object.freeze({CATEGORIES, LOCATIONS, STATUSES, MOVEMENT_TYPES, DEFAULT_SHELF_LIFE, SCHEMAS});
})();
