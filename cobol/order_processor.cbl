IDENTIFICATION DIVISION.
       PROGRAM-ID. ORDER-PROCESSOR.

       DATA DIVISION.
       WORKING-STORAGE SECTION.
       01 WS-CMD-LINE           PIC X(500).
       01 WS-ITEM-COUNT         PIC 9(2) VALUE 0.
       01 WS-IDX                PIC 9(2) VALUE 1.
       01 WS-PTR                PIC 9(3) VALUE 1.

       01 WS-RAW-ITEM           PIC X(50).
       01 WS-PROD-ID            PIC X(10).
       01 WS-PRICE-STR          PIC X(10).
       01 WS-STOCK-STR          PIC X(10).
       01 WS-QTY-STR            PIC X(10).

       01 WS-PRICE              PIC 9(5)V99.
       01 WS-STOCK              PIC 9(4).
       01 WS-QTY                PIC 9(4).
       01 WS-LINE-TOTAL         PIC 9(7)V99.

       01 WS-SUBTOTAL           PIC 9(7)V99 VALUE 0.
       01 WS-DISCOUNT           PIC 9(7)V99 VALUE 0.
       01 WS-TAX                PIC 9(7)V99 VALUE 0.
       01 WS-GRAND-TOTAL        PIC 9(7)V99 VALUE 0.

       01 WS-OUT-SUBTOTAL       PIC Z(6)9.99.
       01 WS-OUT-DISCOUNT       PIC Z(6)9.99.
       01 WS-OUT-TAX            PIC Z(6)9.99.
       01 WS-OUT-TOTAL          PIC Z(6)9.99.
       01 WS-STATUS             PIC X(20) VALUE "SUCCESS".
       01 WS-ERROR-MSG          PIC X(100) VALUE "NONE".

       PROCEDURE DIVISION.
       MAIN-LOGIC.
           ACCEPT WS-CMD-LINE FROM COMMAND-LINE.

           IF WS-CMD-LINE = SPACES
               MOVE "ERROR" TO WS-STATUS
               MOVE "No order items received by COBOL." TO WS-ERROR-MSG
               PERFORM OUTPUT-RESULT
               STOP RUN
           END-IF.

           PERFORM UNTIL WS-PTR > LENGTH OF WS-CMD-LINE
               UNSTRING WS-CMD-LINE DELIMITED BY ";"
                   INTO WS-RAW-ITEM
                   WITH POINTER WS-PTR
               END-UNSTRING

               IF WS-RAW-ITEM NOT = SPACES
                   PERFORM PROCESS-SINGLE-ITEM
               END-IF
           END-PERFORM.

           IF WS-STATUS = "SUCCESS"
               PERFORM CALCULATE-TOTALS
           END-IF.

           PERFORM OUTPUT-RESULT.
           STOP RUN.

       PROCESS-SINGLE-ITEM.
           UNSTRING WS-RAW-ITEM DELIMITED BY ","
               INTO WS-PROD-ID, WS-PRICE-STR, WS-STOCK-STR, WS-QTY-STR
           END-UNSTRING.

           COMPUTE WS-PRICE = FUNCTION NUMVAL(WS-PRICE-STR).
           COMPUTE WS-STOCK = FUNCTION NUMVAL(WS-STOCK-STR).
           COMPUTE WS-QTY   = FUNCTION NUMVAL(WS-QTY-STR).

      *>    Business Rule 1: Quantity must be greater than zero
           IF WS-QTY <= 0
               MOVE "ERROR" TO WS-STATUS
               STRING "Invalid quantity for item " DELIMITED BY SIZE
                      WS-PROD-ID DELIMITED BY SPACE
                      INTO WS-ERROR-MSG
               END-STRING
               EXIT PARAGRAPH
           END-IF.

      *>    Business Rule 2: Stock availability validation
           IF WS-QTY > WS-STOCK
               MOVE "ERROR" TO WS-STATUS
               STRING "Insufficient stock for " DELIMITED BY SIZE
                      WS-PROD-ID DELIMITED BY SPACE
                      INTO WS-ERROR-MSG
               END-STRING
               EXIT PARAGRAPH
           END-IF.

           COMPUTE WS-LINE-TOTAL = WS-PRICE * WS-QTY.
           ADD WS-LINE-TOTAL TO WS-SUBTOTAL.

       CALCULATE-TOTALS.
      *>    Business Rule 3: 10% Discount on orders over $200.00
           IF WS-SUBTOTAL > 200.00
               COMPUTE WS-DISCOUNT ROUNDED = WS-SUBTOTAL * 0.10
           ELSE
               MOVE 0 TO WS-DISCOUNT
           END-IF.

      *>    Business Rule 4: 8% Sales Tax applied after discount
           COMPUTE WS-TAX ROUNDED = (WS-SUBTOTAL - WS-DISCOUNT) * 0.08.
           COMPUTE WS-GRAND-TOTAL = WS-SUBTOTAL - WS-DISCOUNT + WS-TAX.

       OUTPUT-RESULT.
           MOVE WS-SUBTOTAL    TO WS-OUT-SUBTOTAL.
           MOVE WS-DISCOUNT    TO WS-OUT-DISCOUNT.
           MOVE WS-TAX         TO WS-OUT-TAX.
           MOVE WS-GRAND-TOTAL TO WS-OUT-TOTAL.

           DISPLAY "STATUS=" FUNCTION TRIM(WS-STATUS)
                   "|SUBTOTAL=" FUNCTION TRIM(WS-OUT-SUBTOTAL)
                   "|DISCOUNT=" FUNCTION TRIM(WS-OUT-DISCOUNT)
                   "|TAX=" FUNCTION TRIM(WS-OUT-TAX)
                   "|TOTAL=" FUNCTION TRIM(WS-OUT-TOTAL)
                   "|MESSAGE=" FUNCTION TRIM(WS-ERROR-MSG).
