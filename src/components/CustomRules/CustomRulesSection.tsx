import React, { useState } from 'react';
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

    const handleAddRule = () => {
        console.log('Adding/updating rule with data:', newRule);

        if (!newRule.domain.trim() || !newRule.pattern.trim()) {
            return;
        }

        // Check if domain already exists
        const index = rules.findIndex(rule => rule.domain === newRule.domain.trim());

        if (index !== -1) {
            onUpdateRule(index, { domain: newRule.domain.trim(), pattern: newRule.pattern.trim(), excludedPattern: newRule.excludedPattern });
            setShowAddForm(false);
            setNewRule({ domain: '', pattern: '{title}', excludedPattern: [] });
            return;
        }

        onAddRule({
            domain: newRule.domain.trim(),
            pattern: newRule.pattern.trim() || '{title}',
            excludedPattern: newRule.excludedPattern,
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
        const selectedIndices = rules.map((_, index) => index).filter(index => rules[index].enabled);
        onDeleteRule(selectedIndices);
    };

    const handleSelectAll = () => {
        const allIndices = rules.map((_, index) => index);
        onUpdateRule(allIndices, { enabled: true });
    };

    const handleDeSelectAll = () => {
        const allIndices = rules.map((_, index) => index);
        onUpdateRule(allIndices, { enabled: false });
    };

    return (
        <div className='w-full flex flex-col grow gap-2'>
            <div className="w-full flex items-center justify-between">
                <h2 className="grow">Custom Rules</h2>
                <div className="flex items-center gap-2">
                    <Button
                        className="btn-primary"
                        onClick={() => handleSelectAll()}
                    >Select All
                    </Button>
                    <Button
                        className="btn-secondary"
                        onClick={() => handleDeSelectAll()}
                    >Deselect All
                    </Button>
                    <Button
                        className="btn-accent"
                        onClick={() => handleDeleteSelected()}
                    >Delete Selected
                    </Button>
                    <Button
                        className="btn-neutral"
                        onClick={() => setShowAddForm(true)}
                    >Add Custom Rule
                    </Button>
                </div>

            </div>
            <div className={`w-full h-[600px] grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 2xl:grid-cols-7 gap-4 overflow-y-auto pr-2`}>
                {rules.length > 0 &&
                    rules.map((rule, index) => (
                        <CustomRuleCard key={index} rule={rule} index={index} onUpdateRule={onUpdateRule} onDeleteRule={onDeleteRule} handleEditRule={handleEditRule} />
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