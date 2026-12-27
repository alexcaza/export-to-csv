import { byteOrderMark, endOfLine } from "./config.ts";
import { EmptyHeadersError, UnsupportedDataFormatError } from "./errors.ts";
import {
  AcceptedData,
  ColumnHeader,
  ConfigOptions,
  CsvOutput,
  CsvRow,
  FormattedData,
  HeaderDisplayLabel,
  HeaderKey,
  Newtype,
  WithDefaults,
  mkCsvOutput,
  mkCsvRow,
  mkFormattedData,
  mkHeaderDisplayLabel,
  mkHeaderKey,
  pack,
  unpack,
} from "./types.ts";

const getHeaderKey = (columnHeader: ColumnHeader): HeaderKey =>
  typeof columnHeader === "object"
    ? mkHeaderKey(columnHeader.key)
    : mkHeaderKey(columnHeader);

const getHeaderDisplayLabel = (
  columnHeader: ColumnHeader,
): HeaderDisplayLabel =>
  typeof columnHeader === "object"
    ? mkHeaderDisplayLabel(columnHeader.displayLabel)
    : mkHeaderDisplayLabel(columnHeader);

export const thread = <T>(initialValue: T, ...fns: Array<Function>): T =>
  fns.reduce((r, fn) => fn(r), initialValue);

export const addBOM =
  (config: WithDefaults<ConfigOptions>) =>
  (output: CsvOutput): CsvOutput =>
    config.useBom ? mkCsvOutput(unpack(output) + byteOrderMark) : output;

export const addTitle =
  (config: WithDefaults<ConfigOptions>) =>
  (output: CsvOutput): CsvOutput => {
    if (!config.showTitle) {
      return output;
    }

    // Keep titles unquoted unless CSV syntax requires quoting for a single cell.
    const title = config.escapeFormulas
      ? unpack(formatText(config, config.title))
      : config.title;
    return addEndOfLine(output)(mkCsvRow(title));
  };

export const addEndOfLine =
  (output: CsvOutput) =>
  (row: CsvRow): CsvOutput =>
    mkCsvOutput(unpack(output) + unpack(row) + endOfLine);

export const buildRow =
  (config: WithDefaults<ConfigOptions>) =>
  (row: CsvRow, data: FormattedData): CsvRow =>
    addFieldSeparator(config)(mkCsvRow(unpack(row) + unpack(data)));

export const addFieldSeparator =
  (config: WithDefaults<ConfigOptions>) =>
  <T extends Newtype<any, string>>(output: T): T =>
    pack<T>(unpack(output) + config.fieldSeparator);

export const addHeaders =
  (config: WithDefaults<ConfigOptions>, headers: Array<ColumnHeader>) =>
  (output: CsvOutput): CsvOutput => {
    if (!config.showColumnHeaders) {
      return output;
    }

    if (headers.length < 1) {
      throw new EmptyHeadersError(
        "Option to show headers but none supplied. Make sure there are keys in your collection or that you've supplied headers through the config options.",
      );
    }

    let row = mkCsvRow("");
    for (let keyPos = 0; keyPos < headers.length; keyPos++) {
      const header = getHeaderDisplayLabel(headers[keyPos]);
      row = buildRow(config)(row, formatData(config, unpack(header)));
    }

    row = mkCsvRow(unpack(row).slice(0, -1));
    return addEndOfLine(output)(row);
  };

export const addBody =
  <T extends Array<{ [k: string]: AcceptedData }>>(
    config: WithDefaults<ConfigOptions>,
    headers: Array<ColumnHeader>,
    bodyData: T,
  ) =>
  (output: CsvOutput): CsvOutput => {
    let body = output;
    for (let i = 0; i < bodyData.length; i++) {
      let row = mkCsvRow("");
      for (let keyPos = 0; keyPos < headers.length; keyPos++) {
        const header = getHeaderKey(headers[keyPos]);
        const data = bodyData[i][unpack(header)];
        row = buildRow(config)(row, formatData(config, data));
      }

      // Remove trailing comma
      row = mkCsvRow(unpack(row).slice(0, -1));
      body = addEndOfLine(body)(row);
    }

    return body;
  };

/**
 *
 * Convert CsvOutput => string for the typechecker.
 *
 * Useful if you need to take the return value and
 * treat is as a string in the rest of your program.
 */
export const asString = unpack<Newtype<any, string>>;

// Some importers strip leading whitespace or controls before reading a formula.
const formulaPrefix = /^(?:[\t\r\n]|[\s\p{Cc}]*[=+\-@|%])/u;

const quoteField = (
  { fieldSeparator, quoteCharacter }: WithDefaults<ConfigOptions>,
  value: string,
  forceQuotes = false,
): FormattedData => {
  const hasQuote = Boolean(quoteCharacter) && value.includes(quoteCharacter);
  const needsQuotes =
    forceQuotes ||
    hasQuote ||
    (fieldSeparator && value.includes(fieldSeparator)) ||
    value.includes("\n") ||
    value.includes("\r");

  if (!needsQuotes) {
    return mkFormattedData(value);
  }

  // Double the configured quote literally, including characters like $ and |.
  const escaped = hasQuote
    ? value.split(quoteCharacter).join(quoteCharacter + quoteCharacter)
    : value;
  return mkFormattedData(quoteCharacter + escaped + quoteCharacter);
};

const formatText = (
  config: WithDefaults<ConfigOptions>,
  data: string,
  forceQuotes = false,
): FormattedData => {
  const value =
    config.escapeFormulas && formulaPrefix.test(data) ? `'${data}` : data;
  return quoteField(config, value, forceQuotes);
};

const formatNumber = (data: number, decimalSeparator: string): string => {
  if (!decimalSeparator || Number.isInteger(data) || Number.isNaN(data)) {
    return data.toString();
  }

  return decimalSeparator === "locale"
    ? data.toLocaleString()
    : data.toString().replace(".", decimalSeparator);
};

export const formatData = (
  config: WithDefaults<ConfigOptions>,
  data: AcceptedData,
): FormattedData => {
  if (typeof data === "number") {
    return quoteField(config, formatNumber(data, config.decimalSeparator));
  }

  if (typeof data === "boolean" && config.boolDisplay) {
    const label = config.boolDisplay[data ? "true" : "false"];
    return formatText(config, String(label));
  }

  if (typeof data === "string" || data === null || data === undefined) {
    const value = data === undefined ? config.replaceUndefinedWith : data;
    return formatText(
      config,
      value === undefined ? "" : String(value),
      config.quoteStrings,
    );
  }

  throw new UnsupportedDataFormatError(
    `
    typeof ${typeof data} isn't supported. Only number, string, boolean, null and undefined are supported.
    Please convert the data in your object to one of those before generating the CSV.
    `,
  );
};
