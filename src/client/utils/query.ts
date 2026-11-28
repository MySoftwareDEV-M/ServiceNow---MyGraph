import type { SchemaField } from './types'

/**
 * Condition model for the in-page builders.
 * Rows inside a group are ANDed, groups are ORed — exactly how the platform
 * reads `a=1^b=2^ORc=3`. The result is handed to `addEncodedQuery` on the
 * server so the semantics match the platform condition builder.
 */
export interface Condition {
    id: string
    field: string
    op: string
    value: string
    /** Unparsable term from a saved condition, preserved verbatim. */
    raw?: string
}

export interface ConditionGroup {
    id: string
    conditions: Condition[]
}

export interface Operator {
    value: string
    label: string
    noValue?: boolean
    multi?: boolean
    numeric?: boolean
}

export const OPERATORS: Operator[] = [
    { value: '=', label: 'is' },
    { value: '!=', label: 'is not' },
    { value: 'LIKE', label: 'contains' },
    { value: 'NOT LIKE', label: 'does not contain' },
    { value: 'STARTSWITH', label: 'starts with' },
    { value: 'ENDSWITH', label: 'ends with' },
    { value: 'ISEMPTY', label: 'is empty', noValue: true },
    { value: 'ISNOTEMPTY', label: 'is not empty', noValue: true },
    { value: 'IN', label: 'is one of', multi: true },
    { value: 'NOT IN', label: 'is not one of', multi: true },
    { value: '>', label: 'greater than', numeric: true },
    { value: '<', label: 'less than', numeric: true },
]

/** Longest first so `ISNOTEMPTY` wins over `IN`, `NOT LIKE` over `LIKE`. */
const PARSE_ORDER = [
    'ISNOTEMPTY',
    'ISEMPTY',
    'STARTSWITH',
    'ENDSWITH',
    'NOT LIKE',
    'NOT IN',
    'LIKE',
    '>=',
    '<=',
    '!=',
    'IN',
    '>',
    '<',
    '=',
]

const NUMERIC_TYPES = ['integer', 'decimal', 'float', 'long', 'percent_complete', 'order_index']

export function isNumericField(field?: SchemaField): boolean {
    return !!field && NUMERIC_TYPES.indexOf(field.type) !== -1
}

export function operatorFor(op: string): Operator | undefined {
    for (let index = 0; index < OPERATORS.length; index++) {
        if (OPERATORS[index].value === op) {
            return OPERATORS[index]
        }
    }
    return undefined
}

export function operatorsForField(field?: SchemaField): Operator[] {
    if (!field) {
        return OPERATORS
    }
    return OPERATORS.filter((operator) => {
        if (operator.numeric) {
            return isNumericField(field)
        }
        return true
    })
}

export function needsValue(op: string): boolean {
    const operator = operatorFor(op)
    return !operator || !operator.noValue
}

export function isMultiValue(op: string): boolean {
    const operator = operatorFor(op)
    return !!operator && !!operator.multi
}

let counter = 0
export function nextId(prefix: string): string {
    counter += 1
    return prefix + '-' + counter + '-' + Math.random().toString(36).slice(2, 7)
}

export function emptyCondition(): Condition {
    return { id: nextId('cond'), field: '', op: '=', value: '' }
}

export function emptyGroup(): ConditionGroup {
    return { id: nextId('group'), conditions: [emptyCondition()] }
}

function term(condition: Condition): string {
    if (condition.raw) {
        return condition.raw
    }
    if (!condition.field) {
        return ''
    }
    if (!needsValue(condition.op)) {
        return condition.field + condition.op
    }
    if (condition.value === '') {
        return ''
    }
    return condition.field + condition.op + condition.value
}

/** Builder model -> ServiceNow encoded query. */
export function serialize(groups: ConditionGroup[]): string {
    const parts: string[] = []
    groups.forEach((group) => {
        const terms = group.conditions.map(term).filter((text) => text.length > 0)
        if (terms.length) {
            parts.push(terms.join('^'))
        }
    })
    return parts.join('^OR')
}

function parseTerm(text: string): Condition {
    let bestOp = ''
    let bestIndex = -1
    PARSE_ORDER.forEach((op) => {
        const index = text.indexOf(op)
        if (index <= 0) {
            return
        }
        if (bestIndex === -1 || index < bestIndex || (index === bestIndex && op.length > bestOp.length)) {
            bestIndex = index
            bestOp = op
        }
    })
    if (bestIndex === -1) {
        return { id: nextId('cond'), field: '', op: '=', value: '', raw: text }
    }
    const field = text.slice(0, bestIndex)
    const value = text.slice(bestIndex + bestOp.length)
    if (!operatorFor(bestOp)) {
        return { id: nextId('cond'), field: '', op: '=', value: '', raw: text }
    }
    return { id: nextId('cond'), field: field, op: bestOp, value: value }
}

/** Encoded query -> builder model. Unknown terms survive as raw rows. */
export function parse(encoded?: string): ConditionGroup[] {
    const text = String(encoded || '').trim()
    if (!text) {
        return [emptyGroup()]
    }
    // Drop ORDERBY / ORDERBYDESC clauses, they are not conditions.
    const withoutOrder = text.replace(/\^ORDERBY(DESC)?[^^]*/g, '')
    const chunks = withoutOrder.split(/\^OR(?!DERBY)/)
    const groups: ConditionGroup[] = []
    chunks.forEach((chunk) => {
        const terms = chunk
            .split('^')
            .map((part) => part.trim())
            .filter((part) => part.length > 0)
        if (!terms.length) {
            return
        }
        groups.push({ id: nextId('group'), conditions: terms.map(parseTerm) })
    })
    return groups.length ? groups : [emptyGroup()]
}

export function describe(groups: ConditionGroup[]): string {
    const encoded = serialize(groups)
    return encoded || '(no filter — everything is shown)'
}
