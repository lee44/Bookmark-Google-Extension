import React, { useEffect, useState } from 'react';
import { CheckCheck, ListMinus, Plus, Trash2 } from 'lucide-react';
import type { CustomRule } from '../../types/types';
import Button from '../ui/Button';
import CustomRuleForm from './CustomRule';
import CustomRuleCard from './CustomRuleCard';

interface CustomRulesSectionProps {
    rules: CustomRule[];
    onAddRule: (rule: CustomRule) => void;
    onUpdateRule: (index: number | number[], updates: Partial<CustomRule>) => void;
    onDeleteRule: (index: number | number[]) => void;
}

const CustomRulesSection: React.FC<CustomRulesSectionProps> = ({
    rules,
    onAddRule,
    onUpdateRule,
    onDeleteRule
}) => {
    const [showAddForm, setShowAddForm] = useState(false);
    const [newRule, setNewRule] = useState<{ domain: string; pattern: string; excludedPattern: string[] }>({ domain: '', pattern: '', excludedPattern: [] });
    const [selectedRuleIndices, setSelectedRuleIndices] = useState<number[]>([]);
    const selectedRuleCount = selectedRuleIndices.length;

    useEffect(() => {
        setSelectedRuleIndices(prev => prev.filter(index => index < rules.length));
    }, [rules.length]);

    const handleAddRule = (draftExcludedPattern?: string) => {
        const trimmedDraftExcludedPattern = draftExcludedPattern?.trim();
        const excludedPattern = [
            ...newRule.excludedPattern,
            ...(trimmedDraftExcludedPattern ? [trimmedDraftExcludedPattern] : [])
        ].map(pattern => pattern.trim()).filter(Boolean);

        if (!newRule.domain.trim() || !newRule.pattern.trim()) {
            return;
        }

        // Check if domain already exists
        const index = rules.findIndex(rule => rule.domain === newRule.domain.trim());

        if (index !== -1) {
            onUpdateRule(index, { domain: newRule.domain.trim(), pattern: newRule.pattern.trim(), excludedPattern });
            setShowAddForm(false);
            setNewRule({ domain: '', pattern: '{title}', excludedPattern: [] });
            return;
        }

        onAddRule({
            domain: newRule.domain.trim(),
            pattern: newRule.pattern.trim() || '{title}',
            excludedPattern,
            enabled: true
        });

        setNewRule({ domain: '', pattern: '{title}', excludedPattern: [] });
        setShowAddForm(false);
    };

    const handleCancelAdd = () => {
        setNewRule({ domain: '', pattern: '{title}', excludedPattern: [] });
        setShowAddForm(false);
    };

    const handleEditRule = (index: number) => {
        const ruleToEdit = rules[index];

        setNewRule({
            domain: ruleToEdit.domain,
            pattern: ruleToEdit.pattern,
            excludedPattern: ruleToEdit.excludedPattern
        });

        setShowAddForm(true);
    };

    const handleDeleteSelected = () => {
        onDeleteRule(selectedRuleIndices);
        setSelectedRuleIndices([]);
    };

    const handleSelectAll = () => {
        setSelectedRuleIndices(rules.map((_, index) => index));
    };

    const handleDeSelectAll = () => {
        setSelectedRuleIndices([]);
    };

    const handleSelectRule = (index: number) => {
        setSelectedRuleIndices(prev =>
            prev.includes(index)
                ? prev.filter(selectedIndex => selectedIndex !== index)
                : [...prev, index]
        );
    };

    return (
        <div className='w-full flex flex-col grow gap-2'>
            <div className="w-full flex items-center justify-between">
                <h2 className="grow">Custom Rules</h2>
                <div className="flex items-center gap-2">
                    {selectedRuleCount > 0 && (
                        <>
                            <Button
                                className="btn-primary"
                                icon={CheckCheck}
                                onClick={() => handleSelectAll()}
                            >Select All
                            </Button>
                            <Button
                                className="btn-secondary"
                                icon={ListMinus}
                                onClick={() => handleDeSelectAll()}
                            >Deselect All
                            </Button>
                            <Button
                                className="btn-accent"
                                icon={Trash2}
                                onClick={() => handleDeleteSelected()}
                            >Delete Selected
                            </Button>
                        </>
                    )}
                    <Button
                        className="btn-neutral"
                        icon={Plus}
                        onClick={() => setShowAddForm(true)}
                    >Add Custom Rule
                    </Button>
                </div>

            </div>
            <div className="grid h-[600px] w-full grid-cols-1 gap-4 overflow-y-auto pr-2 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                {rules.length > 0 &&
                    rules.map((rule, index) => (
                        <CustomRuleCard
                            key={index}
                            rule={rule}
                            index={index}
                            isSelected={selectedRuleIndices.includes(index)}
                            onSelectRule={handleSelectRule}
                            onUpdateRule={onUpdateRule}
                            onDeleteRule={onDeleteRule}
                            handleEditRule={handleEditRule}
                        />
                    ))

                }
                <CustomRuleForm
                    showForm={showAddForm}
                    setShowForm={setShowAddForm}
                    newRule={newRule}
                    setNewRule={setNewRule}
                    handleAddRule={handleAddRule}
                    handleCancelAdd={handleCancelAdd}
                />
            </div>
        </div>
    );
};

export default CustomRulesSection;
