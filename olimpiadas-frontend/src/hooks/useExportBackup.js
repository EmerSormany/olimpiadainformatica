import Papa from 'papaparse';
import { useToast } from '@chakra-ui/react';

export const useExportBackup = () => {
    const toast = useToast();

    const exportBackup = (registereds) => {
        if (!registereds || registereds.length === 0) {
            toast({
                title: 'Nenhum inscrito encontrado',
                description: 'Não há dados de participantes disponíveis para gerar o backup.',
                status: 'warning',
                duration: 4000,
                isClosable: true,
            });
            return;
        }

        try {
            const rows = registereds.map((registered) => ({
                'Inscritos': registered.name ?? '',
                'CPF': registered.cpf ?? '',
                'WhatsApp': registered.phone ?? '',
                'Série': registered.school_year ?? '',
                'E-mail': registered.email ?? '',
                'Nota':
                    registered.grade !== null &&
                    registered.grade !== undefined &&
                    registered.grade !== ''
                        ? registered.grade
                        : 'Sem Nota',
                'Escola': registered.schools?.name || 'Sem escola',
            }));

            const csv = Papa.unparse(rows);
            const blob = new Blob(['\uFEFF' + csv], {
                type: 'text/csv;charset=utf-8;',
            });

            const today = new Date();
            const formattedDate = [
                today.getFullYear(),
                String(today.getMonth() + 1).padStart(2, '0'),
                String(today.getDate()).padStart(2, '0'),
            ].join('-');

            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `backup-inscritos-opi-${formattedDate}.csv`);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);

            toast({
                title: 'Backup gerado com sucesso!',
                description: `Planilha CSV exportada com ${registereds.length} participante(s).`,
                status: 'success',
                duration: 4000,
                isClosable: true,
            });
        } catch (error) {
            console.error('Erro ao gerar backup CSV:', error);
            toast({
                title: 'Erro ao gerar backup',
                description: 'Não foi possível gerar a planilha CSV dos inscritos.',
                status: 'error',
                duration: 5000,
                isClosable: true,
            });
        }
    };

    return { exportBackup };
};
