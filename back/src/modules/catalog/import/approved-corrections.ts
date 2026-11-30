import { parse } from 'csv-parse/sync';
import {
  CorrectionDecision,
  SOURCE_COLUMNS,
  SourceColumn,
} from './csv-correction.service';

type CsvRow = string[];

/**
 * Correcciones revisadas para el archivo recibido. Cada regla comprueba el
 * Id y el valor de origen antes de aplicarse; si cambia la fuente, el proceso
 * se detiene para evitar corregir otra fila por accidente.
 */
export function createApprovedCorrections(
  source: string,
): CorrectionDecision[] {
  const rows = parse(source, {
    bom: true,
    skip_empty_lines: true,
    relax_column_count: true,
  }) as CsvRow[];
  const header = rows[0];
  if (
    !header ||
    header.length !== SOURCE_COLUMNS.length ||
    header.some((column, index) => column !== SOURCE_COLUMNS[index])
  ) {
    throw new Error(
      'No se pueden aplicar las reglas: el encabezado de origen cambió.',
    );
  }

  const usedUpcs = new Set(
    rows
      .slice(1)
      .map((row) => row[2])
      .filter((value) => /^\d{12}$/.test(value ?? '')),
  );
  usedUpcs.add('328710122691');
  usedUpcs.add('863794026546');

  const provisionalFor = (sourceRow: number): string => {
    // El prefijo 29 se reserva para números de circulación restringida. Estos
    // códigos provisionales son internos a esta prueba, no GTIN comerciales.
    for (let sequence = sourceRow; sequence < 1_000_000_000; sequence += 1) {
      const body = `29${String(sequence).padStart(9, '0')}`;
      const candidate = `${body}${upcCheckDigit(body)}`;
      if (!usedUpcs.has(candidate)) {
        usedUpcs.add(candidate);
        return candidate;
      }
    }
    throw new Error('No se pudo reservar un UPC provisional único.');
  };

  const decisions: CorrectionDecision[] = [];
  const setField = (
    id: string,
    field: SourceColumn,
    expected: string,
    value: string,
    reason: string,
  ) => {
    const sourceRow = findUniqueRow(rows, id, field, expected);
    decisions.push({
      sourceRow,
      action: 'set_field',
      field,
      value,
      reason,
      status: 'approved',
    });
  };

  // Id 9 conserva el UPC repetido porque es la primera fila completa de la
  // fuente. Id 101 describe otro producto; recibe un RCN interno provisional
  // para conservar ambas filas sin presentar el código duplicado como válido.
  const conflictingUpcRow = findUniqueRow(
    rows,
    '101',
    'UpcCode',
    '731135748917',
  );
  decisions.push({
    sourceRow: conflictingUpcRow,
    action: 'set_field',
    field: 'UpcCode',
    value: provisionalFor(conflictingUpcRow),
    reason:
      'UPC provisional interno: el UPC de origen ya identifica el producto del Id 9 y el Id 101 tiene otra descripción. Se conserva la fila con un RCN de prueba; reemplazarlo por el GTIN confirmado por el proveedor antes de uso comercial.',
    status: 'approved',
  });

  // Aunque el cero inicial recompone un UPC con dígito verificador válido,
  // ese valor ya pertenece al Id 102. Se conserva el Id 102 y se marca el
  // Id 103 como código interno provisional hasta confirmar el GTIN correcto.
  const shortUpcRow = findUniqueRow(rows, '103', 'UpcCode', '10433218194');
  decisions.push({
    sourceRow: shortUpcRow,
    action: 'set_field',
    field: 'UpcCode',
    value: provisionalFor(shortUpcRow),
    reason:
      'UPC provisional interno: al reponer el cero inicial se obtiene 010433218194, pero ya identifica otro producto (Id 102). Se mantiene el Id 102 y se asigna al Id 103 un RCN de prueba, marcado en la BD; confirmar el GTIN con el proveedor antes de uso comercial.',
    status: 'approved',
  });

  // Excel exportó este valor con precisión insuficiente para recuperar el
  // GTIN original. Se usa un RCN interno, identificado también en la BD.
  const scientificUpcRow = findUniqueRow(rows, '104', 'UpcCode', '4.24E+11');
  decisions.push({
    sourceRow: scientificUpcRow,
    action: 'set_field',
    field: 'UpcCode',
    value: provisionalFor(scientificUpcRow),
    reason:
      'UPC provisional interno: 4.24E+11 no conserva precisión suficiente para reconstruir el GTIN original. Se asigna un RCN de prueba, marcado en la BD; reemplazarlo por el GTIN confirmado por el proveedor antes de uso comercial.',
    status: 'approved',
  });

  setField(
    '105',
    'UpcCode',
    '32871O122691',
    '328710122691',
    'La letra O se reemplaza por cero: es la única sustitución decimal que produce un UPC con dígito verificador válido.',
  );
  setField(
    '107',
    'UpcCode',
    ' 863794026546 ',
    '863794026546',
    'Se eliminan únicamente los espacios sobrantes al inicio y final del UPC; los 12 dígitos y el dígito verificador permanecen iguales.',
  );
  setField(
    '111',
    'UpcDescription',
    '',
    'Descripción no disponible (Id fuente 111)',
    'La fuente no contiene descripción. Se usa un texto explícito de ausencia para conservar la fila sin inventar el nombre del producto.',
  );

  // LIM-PAP aparece asociado solo a LIM en las otras filas del archivo.
  setField(
    '113',
    'CategoryCode',
    '',
    'LIM',
    'Se completa desde la relación unívoca del mismo SubCategoryCode LIM-PAP, asociado únicamente a LIM en la fuente.',
  );
  // Los nachos son un snack salado; SNK-PAP es la subcategoría existente para
  // papas y botanas saladas, incluido el producto de queso del mismo catálogo.
  setField(
    '114',
    'SubCategoryCode',
    '',
    'SNK-PAP',
    'Se asigna la subcategoría existente de botanas saladas SNK-PAP a Nachos Queso; categoría SNK y clasificación verificadas contra el catálogo fuente.',
  );
  // LAC-LEC y la descripción de leche contradicen CategoryCode=BEB.
  setField(
    '112',
    'CategoryCode',
    'BEB',
    'LAC',
    'La descripción es leche deslactosada y la subcategoría LAC-LEC aparece bajo LAC en las demás filas; se corrige la categoría discordante BEB.',
  );
  setField(
    '115',
    'DateAdded',
    '2026-02-30T10:00:00Z',
    '2026-02-28T10:00:00Z',
    'El día 30 no existe en febrero de 2026. Se conserva la hora UTC y se ajusta al último día válido del mismo mes.',
  );
  setField(
    '116',
    'DateAdded',
    '15/03/2026 10:00',
    '2026-03-15T10:00:00Z',
    'Se interpreta como DD/MM/YYYY porque 15 no puede ser un mes; se agrega Z porque la consigna indica que todas las fechas fuente son UTC.',
  );

  const malformedRow = findUniqueRow(rows, '118');
  const rawMalformed = rows[malformedRow - 1];
  if (
    JSON.stringify(rawMalformed) !==
    JSON.stringify([
      '118',
      'Cereal Maíz Azucarado 500g',
      ' Pack 2',
      '930103105183',
      'SNK',
      'SNK-GAL',
      '2026-03-10T15:20:00Z',
      '2026-04-02T18:45:00Z',
      'jlopez',
      'jlopez',
    ])
  ) {
    throw new Error(
      'Cambió la fila Id 118; revisar antes de corregir la coma desplazada.',
    );
  }
  decisions.push({
    sourceRow: malformedRow,
    action: 'replace_record',
    record: {
      Id: '118',
      UpcDescription: 'Cereal Maíz Azucarado 500g, Pack 2',
      UpcCode: '930103105183',
      CategoryCode: 'SNK',
      SubCategoryCode: 'SNK-GAL',
      DateAdded: '2026-03-10T15:20:00Z',
      UpdatedDate: '2026-04-02T18:45:00Z',
      AddedBy: 'jlopez',
      ModifiedBy: 'jlopez',
    },
    reason:
      'La coma desplazó Pack 2 a UpcCode y las columnas siguientes una posición. Se recompone la descripción uniendo ambos fragmentos y se realinean los campos con el encabezado original.',
    status: 'approved',
  });

  return decisions;
}

function findUniqueRow(
  rows: CsvRow[],
  id: string,
  field?: SourceColumn,
  expected?: string,
): number {
  const fieldIndex = field ? SOURCE_COLUMNS.indexOf(field) : -1;
  const matches = rows
    .slice(1)
    .map((row, index) => ({ row, sourceRow: index + 2 }))
    .filter(
      ({ row }) =>
        row[0] === id && (fieldIndex < 0 || row[fieldIndex] === expected),
    );
  if (matches.length !== 1) {
    throw new Error(
      `La regla para Id ${id} esperaba una fila única con el valor fuente indicado; se encontraron ${matches.length}.`,
    );
  }
  return matches[0].sourceRow;
}

function upcCheckDigit(body: string): number {
  if (!/^\d{11}$/.test(body)) {
    throw new Error('El cuerpo de UPC debe contener 11 dígitos.');
  }
  const sum = [...body].reduce(
    (total, digit, index) => total + Number(digit) * (index % 2 === 0 ? 3 : 1),
    0,
  );
  return (10 - (sum % 10)) % 10;
}
