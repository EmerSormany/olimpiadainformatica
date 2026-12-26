import { Box, TableContainer, Table, Thead, Tr, Th, Tbody, Td, VStack, Heading, Flex, Spinner, HStack, Button, IconButton, Tooltip, useToast, Input
, InputGroup, InputLeftElement, useDisclosure} from "@chakra-ui/react"
import { useEffect, useRef, useState} from "react";
import {useSearchRegistereds} from '../../hooks/useSearchRegisters';
import { usePutGrade } from "../../hooks/usePutGrade";
import { useExportBackup } from "../../hooks/useExportBackup";
import { useImportGrades } from "../../hooks/useImportGrades";
import { TbReload, TbCertificate } from "react-icons/tb";
import { useDelete } from '../../hooks/useDelete';
import GradePopover from "../modals/GradePopover";
import BackupConfirmModal from "../modals/BackupConfirmModal";
import ImportGradesModal from "../modals/ImportGradesModal";
import TruncatedCell from "./TruncatedCell";
import { LuSearch, LuDownload, LuFileSpreadsheet, LuSchool } from "react-icons/lu";
import { supabase } from "../../utils/supabase"; // refatorar
import { normalizeCpf, parseGradesSpreadsheet } from "../../utils/parseGradesSpreadsheet";


export default function RegisteredManagement({ onOpenSchools }) {

    const {searchRegistereds, isLoadingTable, registereds} = useSearchRegistereds()
    const { putGrade } = usePutGrade()
    const toast = useToast()
    const {exclude} = useDelete()
    const { exportBackup } = useExportBackup()
    const { importGrades, isImporting } = useImportGrades()
    const { isOpen: isBackupOpen, onOpen: onBackupOpen, onClose: onBackupClose } = useDisclosure()
    const { isOpen: isImportOpen, onOpen: onImportOpen, onClose: onImportClose } = useDisclosure()
    const [searchTerm, setSearchTerm] = useState('')
    const [importPreview, setImportPreview] = useState({
        fileName: '',
        rows: [],
        matchedCount: 0,
    })
    const fileInputRef = useRef(null)

    useEffect(() => {
        searchRegistereds();
    }, [searchRegistereds])

    const filteredParticipants = registereds.filter((registered) => registered.name.toLowerCase().includes(searchTerm.toLowerCase()))

    const handlePutGrade = (grade, id) => {
        if (grade === '') {
            toast({
                title: 'Nota vazia',
                description: 'Preencha a nota corretamente.',
                status: 'error',
                duration: 3000,
                isClosable: true
            })
        } else {
            putGrade(grade, id)
        }
    }

    const handleDelete = async (table, id) => {
        if (window.confirm('Deseja realmente excluir o inscrito?')) {
            await exclude(table , id) 
            await searchRegistereds()
        }
    }

    const handleSendCertificates = async () => {
        // Confirmação de segurança
        if (!window.confirm("Deseja iniciar o envio dos certificados para os alunos aprovados?")) return;

        // Define qual a nota mínima de aprovação (ex: 60)
        const MINIMUM_GRADE = 0;

        toast({ 
            title: 'Iniciando envios...', 
            description: 'Os certificados estão sendo processados.', 
            status: 'info',
            duration: 4000
        });
        

        // Esse único comando atualiza milhares de linhas de uma vez, 
        // ativando a função apenas para quem tirar a nota necessária e não recebeu ainda.
        const { error } = await supabase
            .from('participants')
            .update({ certificate_status: 'processando' })
            .gte('grade', MINIMUM_GRADE) // Maior ou igual a nota de corte
            .eq('certificate_status', 'pendente'); // Apenas os que ainda não foram enviados

        if (error) {
            toast({ title: 'Erro ao iniciar envios', status: 'error' });
            console.error(error);
        } else {
            toast({ title: 'Sucesso!', description: 'Fila de certificados criada.', status: 'success' });
            // Recarrega a tabela para mostrar o status "processando" na tela
            searchRegistereds(); 
        }
    }

    const handleOpenSpreadsheetPicker = () => {
        if (fileInputRef.current) {
            fileInputRef.current.click();
        }
    }

    const handleSpreadsheetSelect = async (event) => {
        const file = event.target.files?.[0];
        event.target.value = '';

        if (!file) return;

        try {
            const { gradesByCpf } = await parseGradesSpreadsheet(file);

            let matchedCount = 0;
            const previewRows = registereds.map((registered) => {
                const normalizedCpf = normalizeCpf(registered.cpf);
                const matchedGrade = normalizedCpf ? gradesByCpf.get(normalizedCpf) : undefined;
                const willUpdate = matchedGrade !== undefined;

                if (willUpdate) {
                    matchedCount += 1;
                }

                return {
                    ...registered,
                    newGrade: willUpdate ? matchedGrade : registered.grade,
                    willUpdate,
                };
            });

            setImportPreview({
                fileName: file.name,
                rows: previewRows,
                matchedCount,
            });
            onImportOpen();
        } catch (error) {
            console.error('Erro ao ler planilha de notas:', error);
            toast({
                title: 'Erro ao ler planilha',
                description: error.message || 'Não foi possível processar o arquivo selecionado.',
                status: 'error',
                duration: 5000,
                isClosable: true,
            });
        }
    }

    const handleConfirmImportGrades = async () => {
        const updates = importPreview.rows
            .filter((row) => row.willUpdate)
            .map((row) => ({
                id: row.id,
                grade: row.newGrade,
            }));

        const { successCount } = await importGrades(updates);
        if (successCount > 0) {
            await searchRegistereds();
        }
        onImportClose();
    }

    return (
        <Box bg="white" p={6} borderRadius="xl" boxShadow="sm" w="100%">
            <VStack spacing={6} align="stretch">
                <Flex 
                    direction={{base: 'column', md: 'row'}}
                    justify={'space-between'}
                    align={{base: 'stretch', md: 'center'}}
                    borderBottom={'1px solid'}
                    borderColor={'gray.100'}
                    pb={4}
                    gap={4}
                >
                    <HStack spacing={2}>
                        <Tooltip label='Fazer backup dos inscritos em CSV'>
                            <IconButton
                                aria-label='Fazer backup dos inscritos em CSV'
                                icon={<LuDownload size={18} />}
                                colorScheme="greenOlympics"
                                variant="outline"
                                size="sm"
                                onClick={onBackupOpen}
                                isDisabled={isLoadingTable}
                            />
                        </Tooltip>

                        <Tooltip label='Enviar Certificados'>
                            <IconButton
                                aria-label='Enviar Certificados'
                                icon={<TbCertificate size={18} />}
                                colorScheme="greenOlympics"
                                variant="outline"
                                size="sm"
                                onClick={handleSendCertificates}
                                isDisabled={isLoadingTable}
                            />
                        </Tooltip>

                        <Tooltip label='Atualizar Notas'>
                            <IconButton
                                aria-label='Atualizar Notas'
                                icon={<LuFileSpreadsheet size={18} />}
                                colorScheme="greenOlympics"
                                variant="outline"
                                size="sm"
                                onClick={handleOpenSpreadsheetPicker}
                                isDisabled={isLoadingTable}
                            />
                        </Tooltip>

                        <input
                            ref={fileInputRef}
                            type="file"
                            accept=".csv,.xlsx"
                            style={{ display: 'none' }}
                            onChange={handleSpreadsheetSelect}
                        />
                    </HStack>

                    <Heading as="h2" size="md" color="greenOlympics.600" textAlign={'center'} flex={1}>
                        Gerenciamento de Inscritos
                    </Heading>

                    <HStack spacing={2} w={{ base: '100%', md: 'auto' }}>
                        <InputGroup w={{ base: '100%', md: '320px' }}>
                            <InputLeftElement>
                                <LuSearch/>                  
                            </InputLeftElement>
                            <Input  
                                placeholder="Digite o nome do aluno"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                focusBorderColor="greenOlympics.500"
                                borderRadius={'full'}
                                bg={'gray.50'}
                            />
                        </InputGroup>

                        <Tooltip label='Gerenciador de Escolas'>
                            <IconButton
                                aria-label='Gerenciador de Escolas'
                                icon={<LuSchool size={18} />}
                                colorScheme="greenOlympics"
                                variant="outline"
                                size="sm"
                                flexShrink={0}
                                onClick={onOpenSchools}
                            />
                        </Tooltip>
                    </HStack>
                </Flex>

                { isLoadingTable ? (
                    <Flex justify="center" align="center" p={8}>
                        <Spinner color="greenOlympics.500" />
                    </Flex>
                ) : (
                    <TableContainer w={'100%'} overflow={'auto'}>
                        <Table variant="simple" size="sm" layout='fixed' w={'100%'}>
                            <Thead bg="gray.50">
                                <Tr>
                                    <Th py={4} px={2} width={'17%'}>Inscritos (Total: {filteredParticipants.length})</Th>
                                    <Th py={4} px={2} width={'8%'}>CPF</Th>
                                    <Th py={4} px={2} width={'8%'}>WhatsApp</Th>
                                    <Th py={4} px={2} width={'8%'}>Série</Th>
                                    <Th py={4} px={2} width={'16%'}>E-mail</Th>
                                    <Th py={4} px={2} width={'6%'}>Nota</Th>
                                    <Th py={4} px={2} width={'15%'}>Escola</Th>
                                    <Th py={4} px={2} width={'8%'} >
                                        <Flex justify='center'>
                                            <Tooltip label='Recarregar Inscritos'>
                                                <IconButton
                                                    aria-label='Recarregar Inscritos'
                                                    icon={<TbReload size={16} />}
                                                    size='sm'
                                                    colorScheme='greenOlympics'
                                                    onClick={searchRegistereds}
                                                />
                                            </Tooltip>
                                        </Flex>
                                    </Th>
                                </Tr>
                            </Thead>
                            <Tbody>
                                {filteredParticipants.length === 0 ? (
                                <Tr>
                                    <Td colSpan={8} color="gray.400" textAlign="center" py={6}>
                                        {searchTerm ? 'Nenhum aluno encontrado com esse nome.' : 'Nenhum inscrito até o momento.'}
                                    </Td>
                                </Tr>
                                ) : (
                                    filteredParticipants.map((registered) => (
                                    <Tr key={registered.id} _hover={{ bg: 'gray.50' }}>
                                        <Td py={3} px={2} fontWeight="medium" color="gray.700" whiteSpace="normal">
                                            <HStack>
                                                <Tooltip label='Excluir Inscrito'>
                                                    <Button size={'xs'} colorScheme='red' onClick={() => handleDelete('participants', registered.id)}>Del</Button>
                                                </Tooltip>
                                                <div>
                                                    {registered.name} 
                                                </div>
                                            </HStack>
                                        </Td>
                                        <TruncatedCell value={registered.cpf} />
                                        <TruncatedCell value={registered.phone} />
                                        <TruncatedCell value={registered.school_year} />
                                        <TruncatedCell value={registered.email} />
                                        <TruncatedCell value={registered.grade || 'Sem Nota'} />
                                        <Td py={3} px={2} fontWeight="medium" color="gray.700" whiteSpace="normal">
                                            {registered.schools?.name || 'Sem escola'}
                                        </Td>
                                        <Td py={3} px={2} fontWeight="medium" color="gray.700">
                                            <HStack spacing={2} justify='center'>
                                                <GradePopover 
                                                    registered={registered} 
                                                    onSaveGrade={handlePutGrade} 
                                                    />
                                            </HStack>
                                        </Td>
                                    </Tr>
                                ))
                                )}
                            </Tbody>
                        </Table>
                    </TableContainer>
                )}
            </VStack>

            <BackupConfirmModal
                isOpen={isBackupOpen}
                onClose={onBackupClose}
                onConfirm={() => exportBackup(registereds)}
                totalCount={registereds.length}
            />

            <ImportGradesModal
                isOpen={isImportOpen}
                onClose={onImportClose}
                onConfirm={handleConfirmImportGrades}
                isImporting={isImporting}
                fileName={importPreview.fileName}
                previewRows={importPreview.rows}
                matchedCount={importPreview.matchedCount}
            />
        </Box>
    )
}