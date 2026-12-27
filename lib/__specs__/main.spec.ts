import { describe, it, expect } from "bun:test";
import { mkConfig } from "../config.ts";
import { asBlob, generateCsv } from "../generator.ts";
import { ConfigOptions, MediaType } from "../types.ts";
import { asString } from "../helpers.ts";

const mockData = [
  {
    name: "Test 1",
    age: 13,
    average: 8.2,
    approved: true,
    description: "Test 1 description",
    quotedNumber: "01234",
  },
  {
    name: "Test 2",
    age: 11,
    average: 8.2,
    approved: true,
    description: "Test 2 description",
    quotedNumber: "05678",
  },
  {
    name: "Test 4",
    age: 10,
    average: 8.2,
    approved: true,
    description: "Test 3 description",
    quotedNumber: "09999",
  },
];

describe("ExportToCsv", () => {
  it("should create a comma seperated string", () => {
    const options: ConfigOptions = {
      title: "Test Csv",
      useBom: true,
      useKeysAsHeaders: true,
    };

    const string = asString(generateCsv(options)(mockData));
    expect(typeof string === "string").toBeTruthy();
  });

  it("should allow keys with spaces", () => {
    const mockDataOne = [
      {
        "Hello world": "test",
        "this is another string with many spaces": 10,
      },
    ];

    const optionsOne = mkConfig({ useBom: false, useKeysAsHeaders: true });
    const stringOne = asString(generateCsv(optionsOne)(mockDataOne));
    expect(stringOne).toEqual(
      '"Hello world","this is another string with many spaces"\r\n"test",10\r\n',
    );

    const mockDataTwo = [
      {
        "Hello world": "test",
        "this is another string with many spaces": 10,
      },
    ];

    const optionsTwo = mkConfig({
      useBom: false,
      showColumnHeaders: true,
      columnHeaders: ["Hello world", "this is another string with many spaces"],
    });
    const stringTwo = asString(generateCsv(optionsTwo)(mockDataTwo));
    expect(stringTwo).toEqual(
      '"Hello world","this is another string with many spaces"\r\n"test",10\r\n',
    );
  });

  it("should use fieldSeparator if supplied", () => {
    const options: ConfigOptions = {
      title: "Test Csv",
      useBom: false,
      useKeysAsHeaders: true,
      fieldSeparator: ";",
    };

    const string = asString(generateCsv(options)([{ test: "hello" }]));
    expect(string).toEqual('"test"\r\n"hello"\r\n');
  });

  it("should use keys of first object in collection as headers", () => {
    const options: ConfigOptions = {
      title: "Test Csv",
      useBom: true,
      useKeysAsHeaders: true,
    };

    const string = asString(generateCsv(options)(mockData));

    const firstLine = string.split("\n")[0];
    const keys = firstLine.split(",").map((s: string) => s.trim());

    expect(keys).toEqual([
      '"name"',
      '"age"',
      '"average"',
      '"approved"',
      '"description"',
      '"quotedNumber"',
    ]);
  });

  it("should retain order of headers when given as option", () => {
    const options: ConfigOptions = {
      filename: "Test Csv 2",
      useBom: true,
      showColumnHeaders: true,
      columnHeaders: ["name", "average", "age", "approved", "description"],
    };

    const withDefaults = mkConfig(options);

    const output = asString(generateCsv(withDefaults)(mockData));

    const firstLine = output.split("\n")[0];
    const keys = firstLine.split(",").map((s: string) => s.trim());

    expect(keys).toEqual([
      '"name"',
      '"average"',
      '"age"',
      '"approved"',
      '"description"',
    ]);
  });

  it("should only use columns in columnHeaders", () => {
    const options: ConfigOptions = {
      filename: "Test Csv 2",
      useBom: true,
      showColumnHeaders: true,
      columnHeaders: ["name", "age"],
    };

    const output = asString(generateCsv(options)(mockData));

    const firstLine = output.split("\n")[0];
    const keys = firstLine.split(",").map((s: string) => s.trim());

    expect(keys).toEqual(['"name"', '"age"']);
  });

  it("should allow only headers to be generated", () => {
    const options: ConfigOptions = {
      filename: "Test Csv 2",
      useBom: false,
      showColumnHeaders: true,
      columnHeaders: ["name", "age"],
    };

    const output = asString(generateCsv(options)([]));

    expect(output).toEqual('"name","age"\r\n');
  });

  it("should throw when no data supplied", () => {
    const options: ConfigOptions = {
      filename: "Test Csv 2",
      useBom: false,
      showColumnHeaders: false,
    };

    expect(() => {
      generateCsv(options)([]);
    }).toThrow();
  });

  it("should allow null values", () => {
    const options: ConfigOptions = {
      filename: "Test Csv 2",
      useBom: false,
      showColumnHeaders: true,
      useKeysAsHeaders: true,
    };

    const output = asString(
      generateCsv(options)([
        {
          "non-null": 24,
          nullish: null,
        },
      ]),
    );

    expect(output).toBe('"non-null","nullish"\r\n24,"null"\r\n');
  });

  it("should convert undefined to empty string by default", () => {
    const options: ConfigOptions = {
      filename: "Test Csv 2",
      useBom: false,
      showColumnHeaders: true,
      useKeysAsHeaders: true,
    };

    const output = asString(
      generateCsv(options)([
        {
          car: "toyota",
          color: "blue",
        },
        {
          car: "chevrolet",
        },
      ]),
    );

    expect(output).toBe(
      '"car","color"\r\n"toyota","blue"\r\n"chevrolet",""\r\n',
    );
  });

  it("should replace undefined with specified value", () => {
    const options: ConfigOptions = {
      filename: "Test Csv 2",
      useBom: false,
      showColumnHeaders: true,
      useKeysAsHeaders: true,
      replaceUndefinedWith: "TEST",
    };

    const output = asString(
      generateCsv(options)([
        {
          car: "toyota",
          color: "blue",
        },
        {
          car: "chevrolet",
        },
      ]),
    );

    expect(output).toBe(
      '"car","color"\r\n"toyota","blue"\r\n"chevrolet","TEST"\r\n',
    );
  });

  it("should handle varying data shapes by manually setting column headers", () => {
    const options: ConfigOptions = {
      filename: "Test Csv 2",
      useBom: false,
      showColumnHeaders: true,
      columnHeaders: ["car", "color", "town"],
    };

    const output = asString(
      generateCsv(options)([
        {
          car: "toyota",
          color: "blue",
        },
        {
          car: "chevrolet",
        },
        {
          town: "montreal",
        },
      ]),
    );

    expect(output).toBe(
      '"car","color","town"\r\n"toyota","blue",""\r\n"chevrolet","",""\r\n"","","montreal"\r\n',
    );
  });

  it("should escape double quotes when quote is double quote", () => {
    const options: ConfigOptions = {
      quoteCharacter: '"',
      filename: "Test Csv 2",
      useBom: false,
      showColumnHeaders: true,
      useKeysAsHeaders: true,
    };

    const output = asString(
      generateCsv(options)([
        {
          "escape-it": 24,
          song: 'Mack "The Knife"',
        },
      ]),
    );

    expect(output).toBe('"escape-it","song"\r\n24,"Mack ""The Knife"""\r\n');
  });

  it("should not escape double quotes when quote is not double quote", () => {
    const options: ConfigOptions = {
      quoteCharacter: "'",
      filename: "Test Csv 2",
      useBom: false,
      showColumnHeaders: true,
      useKeysAsHeaders: true,
    };

    const output = asString(
      generateCsv(options)([
        {
          "escape-it": 24,
          song: 'Mack "The Knife"',
        },
      ]),
    );

    expect(output).toBe("'escape-it','song'\r\n24,'Mack \"The Knife\"'\r\n");
  });

  it("should properly quote headers", () => {
    const options: ConfigOptions = {
      filename: "Test Csv 2",
      useBom: false,
      showColumnHeaders: true,
      columnHeaders: ["name", "age"],
    };

    const output = asString(generateCsv(options)(mockData));
    const firstLine = output.split("\n")[0];

    expect(firstLine).toBe('"name","age"\r');
  });

  it("should put the title on the first line", () => {
    const options: ConfigOptions = {
      title: "Test Csv 2",
      showTitle: true,
      useBom: false,
      showColumnHeaders: true,
      columnHeaders: ["name", "age"],
    };

    const output = asString(generateCsv(options)(mockData));
    const firstLine = output.split("\n")[0];

    expect(firstLine).toBe("Test Csv 2\r");
  });

  it("should allow for custom file extensions", () => {
    const csvOpts: ConfigOptions = {
      mediaType: MediaType.csv,
    };
    const csvConf = mkConfig(csvOpts);

    const txtOpts: ConfigOptions = {
      mediaType: MediaType.plain,
    };
    const txtConf = mkConfig(txtOpts);

    const tsvOpts: ConfigOptions = {
      mediaType: MediaType.tsv,
    };
    const tsvConf = mkConfig(tsvOpts);

    expect(csvConf.mediaType).toBe(MediaType.csv);
    expect(txtConf.mediaType).toBe(MediaType.plain);
    expect(tsvConf.mediaType).toBe(MediaType.tsv);
  });

  describe("escapeFormulas", () => {
    it("should protect titles, headers and values before CSV quoting", () => {
      const generate = (title: string) =>
        asString(
          generateCsv({
            showTitle: true,
            title,
            useKeysAsHeaders: true,
            escapeFormulas: true,
          })([{ [title]: title }]),
        );

      for (const text of ["=evil", "|2+5", "%2+5", "  +2", "\u0000 @test"]) {
        expect(generate(text)).toBe(
          `\uFEFF'${text}\r\n"'${text}"\r\n"'${text}"\r\n`,
        );
      }

      expect(generate("\n=2+5")).toBe("\uFEFF" + `"'\n=2+5"\r\n`.repeat(3));
    });

    it("should keep a protected title in one cell with quoteStrings off", () => {
      const output = generateCsv({
        useBom: false,
        showTitle: true,
        title: 'Report "A";=2\n=3',
        fieldSeparator: ";",
        quoteStrings: false,
        escapeFormulas: true,
        useKeysAsHeaders: true,
      })([{ name: "  ordinary text" }]);

      expect(asString(output)).toBe(
        '"Report ""A"";=2\n=3"\r\nname\r\n  ordinary text\r\n',
      );
    });

    it("should prefix values starting with formula trigger characters with a single quote", () => {
      const options: ConfigOptions = {
        useBom: false,
        showColumnHeaders: true,
        useKeysAsHeaders: true,
        escapeFormulas: true,
      };

      const output = asString(
        generateCsv(options)([
          {
            equals: "=1+2",
            plus: "+1+2",
            minus: "-1+2",
            at: "@SUM(A1:A2)",
            tab: "\t=1+2",
            carriageReturn: "\r=1+2",
          },
        ]),
      );

      expect(output).toBe(
        '"equals","plus","minus","at","tab","carriageReturn"\r\n' +
          '"\'=1+2","\'+1+2","\'-1+2","\'@SUM(A1:A2)","\'\t=1+2","\'\r=1+2"\r\n',
      );
    });

    it("should not modify values that don't start with formula trigger characters", () => {
      const options: ConfigOptions = {
        useBom: false,
        showColumnHeaders: true,
        useKeysAsHeaders: true,
        escapeFormulas: true,
      };

      const output = asString(
        generateCsv(options)([
          {
            safe: "hello =1+2",
            alsoSafe: "1+2=3",
          },
        ]),
      );

      expect(output).toBe('"safe","alsoSafe"\r\n"hello =1+2","1+2=3"\r\n');
    });

    it("should leave formulas unescaped by default", () => {
      const options: ConfigOptions = {
        showTitle: true,
        title: "=title",
        useBom: false,
        showColumnHeaders: true,
        useKeysAsHeaders: true,
      };

      const output = asString(generateCsv(options)([{ formula: "=1+2" }]));

      expect(output).toBe('=title\r\n"formula"\r\n"=1+2"\r\n');
    });

    it("should escape formulas even when quoteStrings is false", () => {
      const options: ConfigOptions = {
        useBom: false,
        showColumnHeaders: true,
        useKeysAsHeaders: true,
        escapeFormulas: true,
        quoteStrings: false,
      };

      const output = asString(
        generateCsv(options)([{ formula: "=1+2", safe: "hello" }]),
      );

      expect(output).toBe("formula,safe\r\n'=1+2,hello\r\n");
    });

    it("should escape formulas produced via replaceUndefinedWith", () => {
      const options: ConfigOptions = {
        useBom: false,
        showColumnHeaders: true,
        useKeysAsHeaders: true,
        escapeFormulas: true,
        replaceUndefinedWith: "=1+2",
      };

      const output = asString(
        generateCsv(options)([{ car: "toyota", color: undefined }]),
      );

      expect(output).toBe('"car","color"\r\n"toyota","\'=1+2"\r\n');
    });

    it("should quote the formula prefix when it matches the field separator", () => {
      const output = generateCsv({
        useBom: false,
        useKeysAsHeaders: true,
        showTitle: true,
        title: "=title",
        fieldSeparator: "'",
        quoteStrings: false,
        escapeFormulas: true,
        boolDisplay: { true: "=yes", false: "no" },
      })([{ "=header": "=value", flag: true }]);

      expect(asString(output)).toBe(
        `"'=title"\r\n"'=header"'flag\r\n"'=value"'"'=yes"\r\n`,
      );
    });

    it("should double the formula prefix when it matches the quote character", () => {
      const output = generateCsv({
        useBom: false,
        useKeysAsHeaders: true,
        showColumnHeaders: false,
        quoteCharacter: "'",
        quoteStrings: false,
        escapeFormulas: true,
      })([{ text: "=1+2", quantity: 2 }]);

      expect(asString(output)).toBe("'''=1+2',2\r\n");
    });

    it("should protect boolean labels before quoting and preserve negative numbers", () => {
      const generate = (escapeFormulas: boolean) =>
        asString(
          generateCsv({
            useBom: false,
            useKeysAsHeaders: true,
            showColumnHeaders: false,
            decimalSeparator: ",",
            boolDisplay: { true: "=SUM(1,2)", false: "  +2" },
            escapeFormulas,
          })([{ price: -1.5, active: true, hidden: false }]),
        );

      expect(generate(true)).toBe(`"-1,5","'=SUM(1,2)",'  +2\r\n`);
      expect(generate(false)).toBe(`"-1,5","=SUM(1,2)",  +2\r\n`);
    });

    it("should leave numbers and ordinary boolean labels unchanged", () => {
      const options: ConfigOptions = {
        useBom: false,
        showColumnHeaders: true,
        useKeysAsHeaders: true,
        escapeFormulas: true,
        boolDisplay: { true: "TRUE", false: "FALSE" },
      };

      const output = asString(
        generateCsv(options)([{ age: -5, approved: true }]),
      );

      expect(output).toBe('"age","approved"\r\n-5,TRUE\r\n');
    });
  });

  describe("asBlob", () => {
    it("should construct a valid blob based on options", async () => {
      const options: ConfigOptions = {
        title: "Test Csv 2",
        showTitle: true,
        useBom: false,
        showColumnHeaders: true,
        columnHeaders: ["name", "age"],
      };

      const output = generateCsv(options)(mockData);
      const blob = asBlob(options)(output);
      const text = await blob.text();

      expect(blob.type).toBe("text/csv;charset=utf8;");
      expect(text.split("\n")[0]).toBe("Test Csv 2\r");
      expect(blob.size).toBe(65);
    });
  });
});
