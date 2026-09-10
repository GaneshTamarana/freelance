import { useWorkroomStore } from '../store/workroomStore';

export const useMilestoneState = () => {
    const { order, updateMilestoneStatus } = useWorkroomStore();
    
    const activeMilestone = order?.milestones?.find(m => m.status === 'in-progress' || m.status === 'delivered');
    const milestones = order?.milestones || [];
    const totalCount = milestones.length;

    let progressPercent = 0;

    if (order?.status === 'completed') {
        progressPercent = 100;
    } else if (totalCount === 0) {
        if (order?.status === 'delivered' || order?.status === 'under_review') {
            progressPercent = 90;
        } else if (order?.status === 'in_progress' || order?.status === 'active') {
            progressPercent = 50;
        } else if (order?.status === 'revision_requested') {
            progressPercent = 60;
        } else {
            progressPercent = 0;
        }
    } else {
        const weightedSum = milestones.reduce((sum, m) => {
            if (m.status === 'completed' || m.status === 'released') return sum + 1.0;
            if (m.status === 'delivered') return sum + 0.85;
            if (m.status === 'in-progress' || m.status === 'revision') return sum + 0.5;
            return sum;
        }, 0);

        const calculated = (weightedSum / totalCount) * 100;
        const isAllDone = milestones.every(m => m.status === 'completed' || m.status === 'released');
        if (isAllDone) {
            progressPercent = 100;
        } else {
            const fallbackForActive = (order?.status === 'in_progress' || order?.status === 'active') ? 25 : 0;
            progressPercent = Math.min(99, Math.round(calculated > 0 ? calculated : fallbackForActive));
        }
    }

    return {
        milestones,
        activeMilestone,
        progressPercent,
        updateMilestoneStatus
    };
};


