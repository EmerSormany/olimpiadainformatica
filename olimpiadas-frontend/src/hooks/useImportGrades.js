import { useState } from 'react';
import { useToast } from '@chakra-ui/react';
import { supabase } from '../utils/supabase';

const BATCH_SIZE = 10;

export const useImportGrades = () => {
    const [isImporting, setIsImporting] = useState(false);
    const toast = useToast();

    const importGrades = async (updates) => {
        if (!updates || updates.length === 0) {
            return { successCount: 0, errorCount: 0 };
        }

        setIsImporting(true);
        let successCount = 0;
        let errorCount = 0;

        try {
            for (let i = 0; i < updates.length; i += BATCH_SIZE) {
                const batch = updates.slice(i, i + BATCH_SIZE);
                const results = await Promise.all(
                    batch.map(({ id, grade }) =>
                        supabase
                            .from('participants')
                            .update({ grade: String(grade) })
                            .eq('id', id)
                    )
                );

                for (const { error } of results) {
                    if (error) {
                        errorCount += 1;
                        console.error('Erro ao atualizar nota:', error);
                    } else {
                        successCount += 1;
                    }
                }
            }

            if (errorCount === 0) {
                toast({
                    title: 'Notas atualizadas!',
                    description: `${successCount} nota(s) atualizada(s) com sucesso a partir da planilha.`,
                    status: 'success',
                    duration: 4000,
                    isClosable: true,
                });
            } else if (successCount > 0) {
                toast({
                    title: 'Atualização parcial',
                    description: `${successCount} nota(s) atualizada(s), mas ${errorCount} falharam.`,
                    status: 'warning',
                    duration: 5000,
                    isClosable: true,
                });
            } else {
                toast({
                    title: 'Erro ao atualizar notas',
                    description: 'Não foi possível salvar as notas no banco de dados.',
                    status: 'error',
                    duration: 5000,
                    isClosable: true,
                });
            }
        } catch (error) {
            console.error('Erro inesperado ao importar notas:', error);
            toast({
                title: 'Erro inesperado',
                description: 'Ocorreu um erro ao salvar as notas no banco de dados.',
                status: 'error',
                duration: 5000,
                isClosable: true,
            });
            errorCount = updates.length - successCount;
        } finally {
            setIsImporting(false);
        }

        return { successCount, errorCount };
    };

    return { importGrades, isImporting };
};
