'use client';

import { orpc } from '@/lib/orpc';
import { Button } from '@repo/ui/components/button';
import { Input } from '@repo/ui/components/input';
import { H3, P } from '@repo/ui/components/typography';
import { useMutation } from '@tanstack/react-query';
import { Upload } from 'lucide-react';
import { useCallback, useState } from 'react';

type CsvColumn = {
  name: string;
  values: string[];
};

type DiagnosisField = 'codingSystem' | 'code' | 'name' | 'description' | 'isCategory' | 'parentCode';

const DIAGNOSIS_FIELDS: DiagnosisField[] = ['codingSystem', 'code', 'name', 'description', 'isCategory', 'parentCode'];

const DELIMITERS = [
  { value: ',', label: 'Virgule (,)' },
  { value: ';', label: 'Point-virgule (;)' },
  { value: '\t', label: 'Tabulation' },
  { value: '|', label: 'Pipe (|)' }
];

export const UploadDiagnosisCsv = () => {
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [delimiter, setDelimiter] = useState<string>(',');
  const [csvData, setCsvData] = useState<CsvColumn[]>([]);
  const [csvRows, setCsvRows] = useState<string[][]>([]);
  const [columnMapping, setColumnMapping] = useState<Record<string, DiagnosisField | ''>>({});
  const [isLoading, setIsLoading] = useState(false);
  const bulkCreateMutation = useMutation({
    ...orpc.diagnosis.bulkCreate.mutationOptions(),
    onSuccess: (count) => {
      console.log(`${count} diagnostics importés avec succès`);
    },
    onError: (error) => {
      console.error("Erreur lors de l'import:", error);
    }
  });

  const parseCsv = useCallback((content: string, delimiter: string) => {
    const lines = content.trim().split('\n');
    if (lines.length < 2 || !lines[0]) return { columns: [], rows: [] };

    const headers = lines[0].split(delimiter).map((h) => h.trim().replace(/^"|"$/g, ''));
    const rows = lines.slice(1).map((line) => line.split(delimiter).map((cell) => cell.trim().replace(/^"|"$/g, '')));

    const columns = headers.map((header, index) => ({
      name: header,
      values: rows.map((row) => row?.[index] || '').slice(0, 5) // Afficher seulement les 5 premières valeurs pour l'aperçu
    }));

    return { columns, rows };
  }, []);

  const handleFileChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      setCsvFile(file);
      setIsLoading(true);

      try {
        const content = await file.text();
        const { columns, rows } = parseCsv(content, delimiter);
        setCsvData(columns);
        setCsvRows(rows);

        // Réinitialiser le mapping
        const initialMapping: Record<string, DiagnosisField | ''> = {};
        columns.forEach((col) => {
          initialMapping[col.name] = '';
        });
        setColumnMapping(initialMapping);
      } catch (error) {
        console.error('Erreur lors de la lecture du fichier:', error);
      } finally {
        setIsLoading(false);
      }
    },
    [delimiter, parseCsv]
  );

  const handleDelimiterChange = useCallback(
    (newDelimiter: string) => {
      setDelimiter(newDelimiter);

      // Re-parser le fichier si il existe déjà
      if (csvFile) {
        setIsLoading(true);
        csvFile.text().then((content) => {
          const { columns, rows } = parseCsv(content, newDelimiter);
          setCsvData(columns);
          setCsvRows(rows);

          const initialMapping: Record<string, DiagnosisField | ''> = {};
          columns.forEach((col) => {
            initialMapping[col.name] = '';
          });
          setColumnMapping(initialMapping);
          setIsLoading(false);
        });
      }
    },
    [csvFile, parseCsv]
  );

  const handleColumnMappingChange = useCallback((csvColumn: string, diagnosisField: DiagnosisField | '') => {
    setColumnMapping((prev) => ({
      ...prev,
      [csvColumn]: diagnosisField
    }));
  }, []);

  const handleSubmit = useCallback(() => {
    // Créer un index pour mapper les colonnes CSV vers leurs indices
    const columnIndexMap: Record<string, number> = {};
    csvData.forEach((col, index) => {
      columnIndexMap[col.name] = index;
    });

    // Transformer chaque ligne CSV en objet diagnosis
    const mappedDiagnoses = csvRows.map((row, rowIndex) => {
      const diagnosis: Partial<Record<DiagnosisField, any>> = {};

      // Pour chaque champ de diagnosis mappé
      Object.entries(columnMapping).forEach(([csvColumnName, diagnosisField]) => {
        if (diagnosisField && csvColumnName in columnIndexMap) {
          const columnIndex = columnIndexMap[csvColumnName];
          if (columnIndex !== undefined) {
            let rawValue = row[columnIndex] || '';
            let value: any = rawValue;

            // Conversion des types selon le champ
            if (diagnosisField === 'isCategory') {
              // Convertir en boolean
              value = rawValue.toLowerCase() === 'true' || rawValue === '1' || rawValue.toLowerCase() === 'yes';
            } else if (diagnosisField === 'codingSystem') {
              // Valider que c'est un système de code valide
              if (!['ICD-11', 'SNOMED CT'].includes(rawValue)) {
                value = 'ICD-11'; // Valeur par défaut
              }
            }

            diagnosis[diagnosisField] = value;
          }
        }
      });

      return {
        rowIndex: rowIndex + 1, // +1 car on exclut l'en-tête
        ...diagnosis
      };
    });

    const result = mappedDiagnoses
      .map((diagnosis) => ({
        code: typeof diagnosis.code === 'string' ? diagnosis.code.trim() : '',
        name: typeof diagnosis.name === 'string' ? diagnosis.name.replaceAll('- ', '').trim() : '',
        isCategory: !diagnosis.isCategory
      }))
      .filter((diagnosis) => diagnosis.code.length > 0 && diagnosis.name.length > 0 && diagnosis.code !== '_NOCODEASSIGNED');

    bulkCreateMutation.mutate(result);
  }, [bulkCreateMutation, columnMapping, csvData, csvRows]);

  return (
    <div className='space-y-6'>
      <div>
        <H3>Import CSV de diagnostics</H3>
        <P className='text-muted-foreground'>Uploadez un fichier CSV et mappez les colonnes</P>
      </div>

      <div className='space-y-4'>
        <div>
          <label className='text-sm font-medium'>Fichier CSV</label>
          <div className='relative'>
            <Input
              type='file'
              accept='.csv'
              onChange={handleFileChange}
              className='file:mr-4 file:py-1 file:px-4 file:rounded-md file:border-0 file:text-sm file:bg-muted file:text-muted-foreground hover:file:bg-muted/80'
            />
            <Upload className='absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none' />
          </div>
        </div>

        <div>
          <label className='text-sm font-medium'>Délimitateur</label>
          <select value={delimiter} onChange={(e) => handleDelimiterChange(e.target.value)}>
            {DELIMITERS.map((del) => (
              <option key={del.value} value={del.value}>
                {del.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {isLoading && <P>Chargement...</P>}

      {csvData.length > 0 && (
        <div className='space-y-4'>
          <H3>Mappage des colonnes</H3>
          <div className='space-y-3'>
            {csvData.map((column) => (
              <div key={column.name} className='flex flex-col space-y-2 p-3 border rounded-md'>
                <div className='flex items-center justify-between'>
                  <div className='flex-1 min-w-0'>
                    <p className='font-medium truncate'>{column.name}</p>
                    <p className='text-xs text-muted-foreground'>
                      Exemples: {column.values.slice(0, 3).join(', ')}
                      {column.values.length > 3 && '...'}
                    </p>
                  </div>
                  <div className='w-48'>
                    <select
                      value={columnMapping[column.name] || ''}
                      onChange={(e) => handleColumnMappingChange(column.name, e.target.value as DiagnosisField | '')}
                    >
                      <option value=''>Ignorer</option>
                      {DIAGNOSIS_FIELDS.map((field) => (
                        <option key={field} value={field}>
                          {field}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {csvData.length > 0 && (
        <div className='space-y-3'>
          <Button onClick={handleSubmit} className='w-full' disabled={bulkCreateMutation.isPending}>
            {bulkCreateMutation.isPending ? 'Import en cours...' : 'Valider le mapping'}
          </Button>

          {bulkCreateMutation.isPending && (
            <P className='text-muted-foreground text-center'>
              Traitement par lots en cours. Cela peut prendre quelques minutes pour un gros volume de données.
            </P>
          )}

          {bulkCreateMutation.isSuccess && (
            <P className='text-green-600 text-center font-medium'>
              ✅ {bulkCreateMutation.data} diagnostics importés avec succès !
            </P>
          )}

          {bulkCreateMutation.isError && (
            <P className='text-red-600 text-center font-medium'>
              ❌ Erreur lors de l'import. Vérifiez la console pour plus de détails.
            </P>
          )}
        </div>
      )}
    </div>
  );
};
