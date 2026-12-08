/**
 * 单选组直接透出 shadcn 的 RadioGroup / RadioGroupItem。
 *
 * 之前那套 `checked/onChange` 的单体 API 在 Radix 下没有对应物——
 * Radix 的语义是「一组一个 value」，所以调用点改成 value/onValueChange。
 */
export { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
