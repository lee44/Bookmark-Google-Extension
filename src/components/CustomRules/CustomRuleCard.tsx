import { Edit, Trash2 } from "lucide-react";
import type { CustomRule } from "../../types/types";

interface CustomRuleCardProps {
    rule: CustomRule;
    index: number;
    onUpdateRule: (index: number, updates: Partial<CustomRule>) => void;
    onDeleteRule: (index: number) => void;
    handleEditRule: (index: number) => void;
}

const CustomRuleCard = ({ rule, index, onUpdateRule, onDeleteRule, handleEditRule }: CustomRuleCardProps) => {
    return (
        <div key={index} className="p-2 border border-gray-300 bg-white rounded-lg h-fit">
            <div className="flex flex-col items-center justify-between gap-2 h-full">
                <input
                    type="checkbox"
                    checked={rule.enabled}
                    onChange={(e) => {
                        onUpdateRule(index, { enabled: e.target.checked });
                    }}
                    className="checkbox checkbox-primary ml-auto"
                />
                <div className="flex items-center space-x-4 flex-1 h-full w-full">

                    <div className="flex-1 min-w-0 h-full">
                        <div className="flex items-center space-x-6 h-full">
                            <div className="flex flex-1 flex-col items-center gap-2 h-[235px] justify-between overflow-y-auto">
                                <div className="w-full">
                                    <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                                        Domain
                                    </label>
                                    <p className="text-sm text-gray-700 mt-1 font-mono bg-gray-200 px-2 py-1 rounded">
                                        {rule.domain}
                                    </p>
                                </div>
                                <div className="w-full">
                                    <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                                        Content
                                    </label>
                                    <p className="text-sm text-gray-700 mt-1 font-mono bg-gray-200 px-2 py-1 rounded">
                                        {rule.pattern}
                                    </p>
                                </div>
                                <div className="w-full grow h-full">
                                    <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                                        Excluded Patterns
                                    </label>
                                    <div className="flex-1">
                                        {rule.excludedPattern.map((pattern, index) => (
                                            <p key={index} className="text-sm text-gray-700 mt-1 font-mono bg-gray-200 px-2 py-1 rounded">
                                                {pattern}
                                            </p>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="flex items-center space-x-4 ">
                    <button
                        onClick={() => handleEditRule(index)}
                        className="p-1 text-gray-400 hover:text-primary hover:bg-primary-content rounded-md transition-colors cursor-pointer"
                        title="Edit rule"
                    >
                        <Edit size={20} className="" />
                    </button>
                    <button
                        onClick={() => onDeleteRule(index)}
                        className="p-1 text-gray-400 hover:text-secondary hover:bg-secondary-content rounded-md transition-colors cursor-pointer"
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