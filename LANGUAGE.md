# Gingaman BASIC language specification — v0.2.0.1

This describes the implemented dialect, not compatibility with Microsoft, BBC or Commodore BASIC. The future compiler must match observable interpreter semantics.

## Source and syntax

One statement per line, preceded by a unique positive safe-integer line number and whitespace. Blank lines are ignored; statements execute in ascending numeric order. Keywords and ASCII variable names are case-insensitive. Names begin with a letter and continue with letters or digits; an optional final dollar sign selects a string variable. Every character in a name is significant. Reserved keywords cannot be variable names. Strings use double quotes; doubled quotes represent a literal quote. REM accepts arbitrary comment text. Numeric literals accept decimal and scientific notation (E or e). No implicit LET, colon separators, arrays or functions yet.

## Values and operators

Numeric values are finite IEEE 754 binary64 values, including fractional values; overflow, invalid numeric operations and division by zero raise errors. Underflow may round to zero. Unset numeric variables are zero; unset strings are empty. Numeric and string names are distinct (V and V$). LET requires matching types. String addition concatenates; other arithmetic requires numbers. Comparisons require matching types, return -1 for true and 0 for false, and compare numeric values exactly as stored. String comparisons are case-sensitive and lexicographic by UTF-16 code units, not locale or numeric ordering. IF requires a numeric condition; any nonzero value is true.

Precedence, highest first: parentheses; exponentiation (right-associative); unary plus/minus (bind below power on the left, accepted on its right); multiplication/division; addition/subtraction; comparisons. Binary operators other than power associate left to right. Thus 2^3^2 = 512, -2^2 = -4, 2^-1 = 0.5. Some historical BASIC dialects differ.

## Statements

- LET name = expression: evaluate and assign.
- PRINT: output expressions; comma adds a tab, semicolon adds no separator; trailing comma/semicolon suppresses newline. Empty PRINT emits a newline. Strings are unchanged.
- PRINT numeric formatting: round for display to 15 significant digits, strip redundant zeroes, normalise signed zero to 0. After display rounding, nonzero magnitudes >= 1E15 or < 1E-5 use uppercase E with signed exponent; otherwise decimal notation. Stored values and comparisons are not rounded. Therefore 0.1+0.2 prints 0.3 but compares unequal to 0.3.
- GOTO expression: evaluate a numeric line target; it must exist and be a safe integer.
- IF expression THEN statement or numeric line target: execute only if true. FOR/NEXT are prohibited inside IF.
- FOR name = start TO end [STEP step]: evaluate all three numeric expressions once before assigning the initial value. STEP defaults to 1 and must not be zero. Bounds are inclusive. Skip the body if the initial value is already past the limit in the step direction; the initial value remains assigned. NEXT increments the current variable by the saved step and tests the saved limit. On normal termination the variable holds its first out-of-range value. Loops may nest; NEXT optionally names its matching variable. Jumping outside a loop discards its frame; jumping into a loop does not create a frame.
- INPUT name or INPUT "prompt"; name: suspend execution until the host supplies one line. Default prompt is "? ". String input preserves case and spaces; numeric input accepts signed decimal/scientific notation, with surrounding whitespace ignored. Empty, non-decimal or non-finite numeric input is rejected without advancing execution. No input expressions are evaluated. Maximum input length is 4096 characters; newlines are rejected.
- CLS: ask the host to clear the display; it does not change variables or control flow.
- GOSUB expression: jump to a valid numbered line while saving the following instruction and the caller's active FOR frames. The subroutine starts with its own empty loop stack; variables are global. Nested calls are allowed, with a default maximum depth of 256.
- RETURN: restore the saved instruction and caller loop stack, discarding the subroutine's loop frames. RETURN without GOSUB is an error. GOTO within a subroutine does not pop call frames. END/STOP terminate the entire programme.
- REM: no operation.
- END or STOP: terminate execution; reaching the end also terminates.

## Errors and execution

Parse errors identify the source line or BASIC line. Runtime errors identify the BASIC line and stop the VM. FOR/NEXT must be structurally matched at parse time. The default VM cap is one million executed statements (inline IF actions are part of the enclosing instruction); hosts can override it. The browser schedules bounded slices and caps output at 200,000 characters. User STOP is cooperative. These are host/runtime safeguards, not promises of complete hostile-input hardening.

Host contract: VM.waiting is null or a request containing name, prompt and line. runSlice returns true while suspended, but executes no additional instructions; a host must stop scheduling until submitInput(text) returns ok:true, then resume if needed. Invalid submissions return ok:false with an error and keep the request active. STOP cancels pending input. CLS invokes options.clear (default no-op). The browser displays the input prompt and echoes accepted input; host echo is not a PRINT operation. Browser elapsed time includes waiting for user input.

The AST is version 2 and is not a stable public ABI. No compiled backend is implemented yet.
