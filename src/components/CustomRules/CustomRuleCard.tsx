import { Edit, ToggleLeft, ToggleRight, Trash2 } from "lucide-react";
import type { CustomRule } from "../../types/types";

interface CustomRuleCardProps {
    rule: CustomRule;
    index: number;
    isSelected: boolean;
    onSelectRule: (index: number) => void;
    onUpdateRule: (index: number, updates: Partial<CustomRule>) => void;
    onDeleteRule: (index: number) => void;
    handleEditRule: (index: number) => void;
}

const CustomRuleCard = ({ rule, index, isSelected, onSelectRule, onUpdateRule, onDeleteRule, handleEditRule }: CustomRuleCardProps) => {
    const toggleRuleEnabled = () => {
        onUpdateRule(index, { enabled: !rule.enabled });
    };

    return (
        <div
            key={index}
            onMouseDown={(event) => {
                event.preventDefault();
            }}
            onClick={() => onSelectRule(index)}
            className={`group h-fit min-w-0 cursor-pointer rounded-2xl border p-4 text-left text-base-content shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md ${
                isSelected
                    ? 'border-secondary bg-base-300/80 ring-2 ring-secondary/35'
                    : rule.enabled
                        ? 'border-base-content/15 bg-base-200/90'
                        : 'border-base-content/15 bg-base-200/60 opacity-80 hover:border-base-content/35 hover:opacity-100'
            }`}
        >
            <div className="flex flex-col gap-3">
                <div className="space-y-3">
                    <div className="flex items-center justify-between gap-3">
                        <span className="text-xs font-semibold uppercase tracking-[0.18em] text-base-content/55">
                            Rule
                        </span>
                        <button
                            type="button"
                            onMouseDown={(event) => {
                                event.preventDefault();
                                event.stopPropagation();
                            }}
                            onClick={(event) => {
                                event.stopPropagation();
                                toggleRuleEnabled();
                            }}
                            aria-pressed={rule.enabled}
                            aria-label={rule.enabled ? "Set rule inactive" : "Set rule active"}
                            className="cursor-pointer rounded-full p-1.5 text-base-content/50 transition-colors hover:bg-primary/15 hover:text-primary"
                            title={rule.enabled ? "Set rule inactive" : "Set rule active"}
                        >
                            {rule.enabled ? (
                                <ToggleRight size={28} className="text-primary" />
                            ) : (
                                <ToggleLeft size={28} className="text-base-content/35" />
                            )}
                        </button>
                    </div>
                    <div className="w-full">
                        <label className="text-xs font-medium uppercase tracking-wide text-base-content/70">
                            Domain
                        </label>
                        <p className="mt-1 min-h-9 break-words rounded-lg bg-base-300/80 px-3 py-2 font-mono text-sm leading-5 text-base-content">
                            {rule.domain}
                        </p>
                    </div>
                    <div className="w-full">
                        <label className="text-xs font-medium uppercase tracking-wide text-base-content/70">
                            Content
                        </label>
                        <p className="mt-1 min-h-9 break-words rounded-lg bg-base-300/80 px-3 py-2 font-mono text-sm leading-5 text-base-content">
                            {rule.pattern}
                        </p>
                    </div>
                    <div className="w-full">
                        <label className="text-xs font-medium uppercase tracking-wide text-base-content/70">
                            Excluded Patterns {rule.regexExclusions && <span className="badge badge-sm badge-secondary ml-1">Regex</span>}
                        </label>
                        <div className="mt-1 space-y-1">
                            {rule.excludedPattern.map((pattern, index) => (
                                <p key={index} className="break-words rounded-lg bg-base-300/80 px-3 py-2 font-mono text-sm leading-5 text-base-content">
                                    {pattern}
                                </p>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="flex items-center justify-end gap-2 border-t border-base-content/10 pt-3">
                    <button
                        type="button"
                        onClick={(event) => {
                            event.stopPropagation();
                            handleEditRule(index);
                        }}
                        className="cursor-pointer rounded-lg p-2 text-base-content/50 transition-colors hover:bg-primary/15 hover:text-primary"
                        title="Edit rule"
                    >
                        <Edit size={20} className="" />
                    </button>
                    <button
                        type="button"
                        onClick={(event) => {
                            event.stopPropagation();
                            onDeleteRule(index);
                        }}
                        className="cursor-pointer rounded-lg p-2 text-base-content/50 transition-colors hover:bg-secondary/15 hover:text-secondary"
                        title="Delete rule"
                    >
                        <Trash2 size={20} className="" />
                    </button>
                </div>
            </div>
        </div>
    )
}

export default CustomRuleCard
