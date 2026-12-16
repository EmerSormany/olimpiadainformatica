import { useState } from 'react';
import {
    Badge,
    Box,
    Button,
    Flex,
    HStack,
    Modal,
    ModalBody,
    ModalCloseButton,
    ModalContent,
    ModalFooter,
    ModalHeader,
    ModalOverlay,
    Table,
    TableContainer,
    Tbody,
    Td,
    Text,
    Th,
    Thead,
    Tr,
    VStack,
} from '@chakra-ui/react';

const formatDisplayGrade = (grade) => {
    if (grade !== null && grade !== undefined && grade !== '') {
        return grade;
    }
    return 'Sem Nota';
};

export default function ImportGradesModal({
    isOpen,
    onClose,
    onConfirm,
    isImporting,
    fileName,
    previewRows,
    matchedCount,
}) {
    const [showOnlyUpdated, setShowOnlyUpdated] = useState(false);

    const displayedRows = showOnlyUpdated
        ? previewRows.filter((row) => row.willUpdate)
        : previewRows;

    const unchangedCount = previewRows.length - matchedCount;

    const handleClose = () => {
        if (isImporting) return;
        setShowOnlyUpdated(false);
        onClose();
    };

    const handleConfirm = async () => {
        await onConfirm();
        setShowOnlyUpdated(false);
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={handleClose}
            size="6xl"
            scrollBehavior="inside"
            isCentered
            closeOnOverlayClick={!isImporting}
            closeOnEsc={!isImporting}
        >
            <ModalOverlay backdropFilter="blur(2px)" />
            <ModalContent maxH="88vh">
                <ModalHeader pb={2}>
                    <VStack align="start" spacing={1}>
                        <Text fontSize="lg" fontWeight="bold" color="greenOlympics.600">
                            Confirmar Atualização de Notas
                        </Text>
                        <Text fontSize="sm" fontWeight="normal" color="gray.600">
                            Confira abaixo como ficará a tabela de inscritos após a importação da planilha{' '}
                            <Text as="span" fontWeight="semibold" color="gray.800">
                                {fileName}
                            </Text>
                            . As notas só serão salvas no banco de dados após sua confirmação.
                        </Text>
                    </VStack>
                </ModalHeader>
                <ModalCloseButton isDisabled={isImporting} />

                <ModalBody pt={2}>
                    <Flex
                        direction={{ base: 'column', md: 'row' }}
                        justify="space-between"
                        align={{ base: 'start', md: 'center' }}
                        gap={3}
                        mb={4}
                        p={3}
                        bg="gray.50"
                        borderRadius="md"
                        border="1px solid"
                        borderColor="gray.200"
                    >
                        <HStack spacing={2} wrap="wrap">
                            <Badge colorScheme="gray" px={2} py={1} borderRadius="md">
                                Total de inscritos: {previewRows.length}
                            </Badge>
                            <Badge colorScheme="green" px={2} py={1} borderRadius="md">
                                Notas a atualizar: {matchedCount}
                            </Badge>
                            <Badge colorScheme="orange" px={2} py={1} borderRadius="md">
                                Sem alteração: {unchangedCount}
                            </Badge>
                        </HStack>

                        <HStack spacing={2}>
                            <Button
                                size="xs"
                                colorScheme="greenOlympics"
                                variant={!showOnlyUpdated ? 'solid' : 'outline'}
                                onClick={() => setShowOnlyUpdated(false)}
                            >
                                Tabela completa ({previewRows.length})
                            </Button>
                            <Button
                                size="xs"
                                colorScheme="greenOlympics"
                                variant={showOnlyUpdated ? 'solid' : 'outline'}
                                onClick={() => setShowOnlyUpdated(true)}
                            >
                                Apenas atualizados ({matchedCount})
                            </Button>
                        </HStack>
                    </Flex>

                    {matchedCount === 0 && (
                        <Box
                            mb={4}
                            p={3}
                            bg="orange.50"
                            border="1px solid"
                            borderColor="orange.200"
                            borderRadius="md"
                        >
                            <Text fontSize="sm" color="orange.800">
                                Nenhum CPF da planilha corresponde aos inscritos cadastrados. Nenhuma alteração será realizada.
                            </Text>
                        </Box>
                    )}

                    <TableContainer
                        border="1px solid"
                        borderColor="gray.200"
                        borderRadius="md"
                        overflowX="auto"
                    >
                        <Table variant="simple" size="sm">
                            <Thead bg="gray.50" position="sticky" top={0} zIndex={1}>
                                <Tr>
                                    <Th py={3} px={2}>Inscrito</Th>
                                    <Th py={3} px={2}>CPF</Th>
                                    <Th py={3} px={2}>WhatsApp</Th>
                                    <Th py={3} px={2}>Série</Th>
                                    <Th py={3} px={2}>E-mail</Th>
                                    <Th py={3} px={2}>Nota</Th>
                                    <Th py={3} px={2}>Escola</Th>
                                </Tr>
                            </Thead>
                            <Tbody>
                                {displayedRows.length === 0 ? (
                                    <Tr>
                                        <Td colSpan={7} textAlign="center" py={6} color="gray.400">
                                            Nenhum inscrito para exibir neste filtro.
                                        </Td>
                                    </Tr>
                                ) : (
                                    displayedRows.map((row) => (
                                        <Tr
                                            key={row.id}
                                            bg={row.willUpdate ? 'green.50' : 'white'}
                                            _hover={{ bg: row.willUpdate ? 'green.100' : 'gray.50' }}
                                        >
                                            <Td py={2.5} px={2} fontWeight="medium" color="gray.700" whiteSpace="normal">
                                                {row.name}
                                            </Td>
                                            <Td py={2.5} px={2} color="gray.700" whiteSpace="nowrap">
                                                {row.cpf}
                                            </Td>
                                            <Td py={2.5} px={2} color="gray.700" whiteSpace="nowrap">
                                                {row.phone}
                                            </Td>
                                            <Td py={2.5} px={2} color="gray.700" whiteSpace="nowrap">
                                                {row.school_year}
                                            </Td>
                                            <Td py={2.5} px={2} color="gray.700" maxW="200px" isTruncated>
                                                {row.email}
                                            </Td>
                                            <Td py={2.5} px={2} whiteSpace="nowrap">
                                                {row.willUpdate ? (
                                                    <VStack align="start" spacing={0.5}>
                                                        <Badge colorScheme="green" fontSize="xs" px={2} py={0.5}>
                                                            {row.newGrade}
                                                        </Badge>
                                                        <Text fontSize="2xs" color="gray.500">
                                                            Antes: {formatDisplayGrade(row.grade)}
                                                        </Text>
                                                    </VStack>
                                                ) : (
                                                    <Text color="gray.500">
                                                        {formatDisplayGrade(row.grade)}
                                                    </Text>
                                                )}
                                            </Td>
                                            <Td py={2.5} px={2} color="gray.700" whiteSpace="normal">
                                                {row.schools?.name || 'Sem escola'}
                                            </Td>
                                        </Tr>
                                    ))
                                )}
                            </Tbody>
                        </Table>
                    </TableContainer>
                </ModalBody>

                <ModalFooter borderTop="1px solid" borderColor="gray.100">
                    <Button variant="ghost" onClick={handleClose} isDisabled={isImporting}>
                        Cancelar
                    </Button>
                    <Button
                        colorScheme="greenOlympics"
                        ml={3}
                        onClick={handleConfirm}
                        isLoading={isImporting}
                        loadingText="Salvando notas..."
                        isDisabled={matchedCount === 0}
                    >
                        Confirmar e Salvar ({matchedCount})
                    </Button>
                </ModalFooter>
            </ModalContent>
        </Modal>
    );
}
