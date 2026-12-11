Form Object Model and its use case in React

The form model  architecture decouples form logic from the UI layer by splitting it into two packages: Form Object Model, a framework-agnostic TypeScript library built with OOP and design patterns that encapsulates state, validation rules, value transformations, and payload construction within a clean domain layer; and useTypedForm, a lightweight React adapter that subscribes the view to state updates emitted by the Form instance as events occur. By keeping business rules and state management outside the framework's lifecycle, the core remains portable, maintainable, and easy to test, while React simply reacts and renders.

Why Replace Native Validations with Additional JavaScript?

Client-side form management in JavaScript is not a security layer—anything running in the browser can be inspected or bypassed, so definitive validation and authorization always belong on the server. Instead, this hook exists to solve user experience, state predictability, and end-to-end type safety. By decoupling visual formatting masks from raw domain values, tracking granular field metadata (touched and dirty states), and enforcing strict TypeScript mappings to your target payload, it keeps complex forms clean and maintainable without confusing UI ergonomics with backend security.

Understanding the Form Structure

Form children can have a set of attributes that affect their validation, producing specific validity states when any of them fail:

Form Children:

Select
Textarea
Input (and its types): 
button
checkbox
color
date
datetime-local
email
file
hidden
image
month
number
password
radio
range
reset
search
submit
tel
text
time
url
week

VALIDATION SETS

Form children can have a set of attributes that affect their validation, producing the corresponding validity states when any of them fail:


Attribute
Validity state
Required
valueMissing
Min
rangeUnderflow
Max
rangeOverflow
Min length
tooShort
Max length
tooLong
Step
stepMismatch
Type
typeMismatch
Pattern
patternMismatch


Each form child can have a set of validations, and different form children can share the same validation rules. The rules are mapped as follows:

Validations Set
Element
Type
class FileValidations
Input
file
class BooleanValidations
Input
checkbox (standalone)
class NumberValidations
Input
number


Input 
range
class SingleOptionValidations
Select
single


Input
radio
class MultipleOptionValidations
Select
Multiple


Input
Checkbox (multiple)
class TextValidations
Textarea
-


Input
text


Input
search


Input
hidden


Input
password
class SpecificPatternValidations
Input
email


Input
phone


Input
tel


Input
url


Input
color
class TimeValidations
Input
time


Input
week


Input
Month


Input
Date


Input
Date time local



Different kinds of form children can share the same validation set if:

All validation methods expect the same input type.
The validation methods work properly without relying on conditions tied to specific child attributes.

Form: From UI to API Payload

Instead of storing payloadValue inside FormControl or relying on a generic unknown -> T parser layer, each control extracts and normalizes native DOM values into a single, unified ValidatorInput contract. Because not all target properties exist directly on raw DOM elements or events (such as normalized abstractions like valueAsText or valueAsArray), FormControl receives the DOM element instance (or event target) and utilizes a dedicated builder method (such as buildValidatorInput(element)) to construct the standardized object expected by all validators.






export interface ValidatorInput {
  valueAsText: string;
  valueAsNumber: number;
  valueAsDate: Date | null;
  checked: boolean;
  files: File[];
  valueAsArray: string[];
}


Note: For <input type="datetime-local">, valueAsDate is normalized via valueAsDate ?? (Number.isNaN(valueAsNumber) ? null : new Date(valueAsNumber)), while valueAsText maps from element.value and valueAsArray collects selected values (such as selected <option> values in <select multiple> or checked values in a checkbox group).
Pipeline Architecture:
DOM Event -> FormControl (buildValidatorInput) -> ValidationSet -> form.getPayload(adapters) -> Payload DTO
1. Input Extraction (FormControl): The FormControl receives the DOM element instance and builds the unified ValidatorInput object via its builder method, standardizing all control attributes.
2. Validation (ValidationSet): Evaluates the unified ValidatorInput directly with full type safety—destructuring only the specific properties it requires—without needing to branch on element kinds or handle unknown types.
3. Payload Construction (form.getPayload(adapters)): The FormControl remains unaware of the final API contract. form.getPayload() accepts a typed configuration object of adapter functions—one per payload property—transforming each control's validated input contract into the exact target Payload DTO shape.
There are four possible validation results:
Valid / Invalid: The input contract was evaluated against a configured validation rule and passed or failed.
Not applicable: The validation rule does not logically apply to that data type (for example, validating string length on a number).
Undefined: The validation rule was not configured.





VALIDATIONS RULES BY VALIDATIONS SET

class NumberValidations

Applicable elements: <input type="number">, <input type="range">
Control input properties used: valueAsText, valueAsNumber



Validation
Rule for isValid
Required
Valid if valueAsText.trim().length > 0 and !Number.isNaN(valueAsNumber).
Min
Valid if !Number.isNaN(valueAsNumber) and valueAsNumber >= min.
Max
Valid if !Number.isNaN(valueAsNumber) and valueAsNumber <= max.
Min length
Not applicable
Max length
Not applicable
Step
Valid if (valueAsNumber - base) % step === 0.
Type
Valid if valueAsText === "" or Number.isFinite(valueAsNumber).
Pattern
Valid if valueAsText matches the configured regex pattern.


class ColorValidations
Applicable elements: <input type="color">
Control input properties used: valueAsText
Validation
Rule for isValid
Required
Valid if valueAsText.length > 0.
Min
Not applicable
Max
Not applicable
Min length
Not applicable
Max length
Not applicable
Step
Not applicable
Type
Valid if valueAsText matches a valid CSS hexadecimal color format (#rrggbb).
Pattern
Valid if valueAsText matches the configured regex pattern.



class FileValidations

Applicable elements: <input type="file">
Control input properties used: files



Validation
Rule for isValid
Required
Valid if files.length > 0 and each File is defined with a non-empty name.
Min
Not applicable
Max
Not applicable
Min length
Not applicable
Max length
Not applicable
Step
Valid if the file count or size aligns with the configured incremental step.
Type
Valid if every file's MIME type or extension matches the configured accept rule.
Pattern
Valid if every file.name matches the configured regex pattern.


class BooleanValidations

Applicable elements: <input type="checkbox"> (standalone boolean toggle)
Control input properties used: checked


Validation
Rule for isValid
Required
Valid if checked === true.
Min
Not applicable
Max
Not applicable
Min length
Not applicable
Max length
Not applicable
Step
Not applicable
Type
Valid if typeof checked === "boolean".
Pattern
Not applicable



class TextValidations

Applicable elements: <textarea>, <input type="text">, <input type="search">, <input type="hidden">
Control input properties used: valueAsText


Validation
Rule for isValid
Required
Valid if valueAsText.length > 0.
Min
Not applicable
Max
Not applicable
Min length
Valid if valueAsText.length >= minLength.
Max length
Valid if valueAsText.length <= maxLength.
Step
Not applicable
Type
Valid if typeof valueAsText === "string".
Pattern
Valid if valueAsText matches the configured regex pattern.



class SpecificPatternValidations extends TextValidations

Applicable elements: <input type="email">, <input type="password">, <input type="tel">, <input type="url">
Control input properties used: valueAsText


Type
Valid if valueAsText matches the built-in format rule for that specific input subtype (e.g., email or URL syntax).
Pattern
Not applicable (handled by the specialized subtype Type rule, or evaluates an additional custom regex if configured).



class SingleOptionValidations

Applicable elements: <select> (single), <input type="radio">
Control input properties used: valueAsText



Validation
Rule for isValid
Required
Valid if valueAsText !== "".
Min
Not applicable
Max
Not applicable
Min length
Not applicable
Max length
Not applicable
Step
Not applicable
Type
Valid if valueAsText belongs to the allowed set of options.
Pattern
Not applicable



class MultipleOptionValidations

Applicable elements: <select multiple>, <input type="checkbox"> (grouped)
Control input properties used: valueAsArray


Validation
Rule for isValid
Required
Valid if valueAsArray.length > 0.
Min
Not applicable
Max
Not applicable
Min length
Valid if valueAsArray.length >= minLength.
Max length
Valid if valueAsArray.length <= maxLength.
Step
Not applicable
Type
Valid if every selected value in valueAsArray belongs to the allowed set of options.
Pattern
Not applicable



class TimeValidations

Applicable elements: <input type="date">, <input type="datetime-local">, <input type="time">, <input type="month">, <input type="week">
Control input properties used: valueAsText, valueAsDate



Validation
Rule for isValid
Required
Valid if valueAsText !== "" and valueAsDate instanceof Date && !Number.isNaN(valueAsDate.getTime()).
Min
Valid if valueAsDate !== null and valueAsDate.getTime() >= minDate.getTime().
Max
Valid if valueAsDate !== null and valueAsDate.getTime() <= maxDate.getTime().
Min length
Not applicable
Max length
Not applicable
Step
Valid if the elapsed time from the reference Date aligns with the configured step interval.
Type
Valid if valueAsText === "" or (valueAsDate instanceof Date && !Number.isNaN(valueAsDate.getTime())).
Pattern
Not applicable




