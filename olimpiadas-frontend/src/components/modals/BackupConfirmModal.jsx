import { useRef } from 'react';
import {
    AlertDialog,
    AlertDialogBody,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogContent,
    AlertDialogOverlay,
    Button,
    Text,
} from '@chakra-ui/react';

export default function BackupConfirmModal({ isOpen, onClose, onConfirm, totalCount }) {
    const cancelRef = useRef(null);

    const handleConfirm = () => {
        onConfirm();
        onClose();
    };

    return (
        <AlertDialog
            isOpen={isOpen}
            leastDestructiveRef={cancelRef}
            onClose={onClose}
            isCentered
        >
            <AlertDialogOverlay>
                <AlertDialogContent>
                    <AlertDialogHeader fontSize="lg" fontWeight="bold" color="greenOlympics.600">
                        Confirmar Backup
                    </AlertDialogHeader>

                    <AlertDialogBody>
                        <Text color="gray.700">
                            Deseja realmente fazer o backup dos participantes inscritos?
                        </Text>
                        <Text fontSize="sm" color="gray.500" mt={2}>
                            Será gerada uma planilha CSV com os dados de {totalCount} participante(s).
                        </Text>
                    </AlertDialogBody>

                    <AlertDialogFooter>
                        <Button ref={cancelRef} onClick={onClose} variant="ghost">
                            Cancelar
                        </Button>
                        <Button colorScheme="greenOlympics" onClick={handleConfirm} ml={3}>
                            Sim, fazer backup
                        </Button>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialogOverlay>
        </AlertDialog>
    );
}
