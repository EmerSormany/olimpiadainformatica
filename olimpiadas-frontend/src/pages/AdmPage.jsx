import { Box, Container, useDisclosure, Modal, ModalOverlay, ModalContent, ModalCloseButton, ModalBody } from '@chakra-ui/react';
import SchoolsManagement from '../components/admin/SchoolsManagement';
import RegisteredManagement from '../components/admin/RegisteredManagement';

export default function AdmPage({ session }) {
  const {isOpen, onClose, onOpen} = useDisclosure()

  if (!session) return null;

  return (
    <Container maxW="100%" py={3} px={{base: 2, md: 3}}>
      <Box w='100%'>
        <RegisteredManagement onOpenSchools={onOpen} />
      </Box>

      <Modal isOpen={isOpen} onClose={onClose} size={'4xl'} scrollBehavior='inside'>
        <ModalOverlay backdropFilter={'blur(3px)'}/>
        <ModalContent bg={'transparent'} boxShadow={'none'}>
          <ModalCloseButton zIndex={1} top={4} right={4}/>
          <ModalBody p={0}>
            <SchoolsManagement />
          </ModalBody>
        </ModalContent>
      </Modal>

    </Container>
  );
}