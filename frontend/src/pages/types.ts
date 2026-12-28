export type PageProps = {
  data: any;
  agents: any[];
  tasks: any[];
  task?: any;
  loading: boolean;
  onLoad: () => void;
  onAction: (label: string, action: () => Promise<any>) => Promise<any>;
  onModal: (name: string) => void;
  onControl: (action: string, taskId?: string) => void;
  onAttack: (type: string) => void;
};

export const arr = (value: any) => Array.isArray(value) ? value : [];
export const tone = (status: string) => status === "COMPLETED" || status === "ACTIVE" || status === "BLOCKED" ? "success" : status === "FAILED" || status === "CANCELLED" ? "danger" : "warning";
