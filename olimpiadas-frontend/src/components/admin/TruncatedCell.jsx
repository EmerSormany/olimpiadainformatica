import { useEffect, useRef, useState } from "react";
import { Box, Td, Tooltip } from "@chakra-ui/react";

export default function TruncatedCell({ value, ...tdProps }) {
    const contentRef = useRef(null);
    const [isTruncated, setIsTruncated] = useState(false);

    const displayValue = value ?? '';

    useEffect(() => {
        const element = contentRef.current;
        if (!element) return;

        const checkTruncation = () => {
            setIsTruncated(element.scrollWidth > element.clientWidth);
        };

        checkTruncation();

        const observer = new ResizeObserver(checkTruncation);
        observer.observe(element);

        return () => observer.disconnect();
    }, [displayValue]);

    return (
        <Td py={3} px={2} fontWeight="medium" color="gray.700" overflow="hidden" {...tdProps}>
            <Tooltip label={String(displayValue)} isDisabled={!isTruncated} hasArrow>
                <Box w="100%">
                    <Box
                        ref={contentRef}
                        w="100%"
                        overflow="hidden"
                        textOverflow="ellipsis"
                        whiteSpace="nowrap"
                    >
                        {displayValue}
                    </Box>
                </Box>
            </Tooltip>
        </Td>
    );
}
