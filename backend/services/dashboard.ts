import { type Principal, farmerRecord } from './access';
import { type Row } from '../database/csv';
import { tables } from '../database/data';
import { type Escalation, countOpenEscalations, visibleEscalations } from './escalations';

export interface FarmerDashboard {
  role: 'farmer';
  loans: Row[];
  orders: Row[];
  claims: Row[];
  subsidies: Row[];
  escalations: Escalation[];
}

export interface OfficerDashboard {
  role: 'field_officer';
  district: string;
  farmers: Array<{ farmer_id: string; name: string; village: string; overdue: boolean; pendingSubsidies: number }>;
  escalations: Escalation[];
}

export interface ExpertDashboard {
  role: 'expert';
  escalations: Escalation[];
}

export interface AdminDashboard {
  role: 'admin';
  farmers: number;
  ordersByStatus: Record<string, number>;
  openEscalations: number;
}

export type DashboardData = FarmerDashboard | OfficerDashboard | ExpertDashboard | AdminDashboard;

export function dashboardFor(principal: Principal): DashboardData {
  const data = tables();
  switch (principal.role) {
    case 'farmer':
      return {
        role: 'farmer',
        loans: data.loans.filter((row) => row.farmer_id === principal.id),
        orders: data.orders
          .filter((row) => row.farmer_id === principal.id)
          .sort((a, b) => b.ordered_on.localeCompare(a.ordered_on)),
        claims: data.claims.filter((row) => row.farmer_id === principal.id),
        subsidies: data.subsidyApplications.filter((row) => row.farmer_id === principal.id),
        escalations: visibleEscalations(principal),
      };
    case 'field_officer': {
      const district = principal.district ?? '';
      const farmers = data.farmers
        .filter((farmer) => farmer.district === district)
        .map((farmer) => ({
          farmer_id: farmer.farmer_id,
          name: farmer.name,
          village: farmer.village,
          overdue: data.loans.some((loan) => loan.farmer_id === farmer.farmer_id && loan.status === 'overdue'),
          pendingSubsidies: data.subsidyApplications.filter(
            (row) => row.farmer_id === farmer.farmer_id && row.status !== 'approved' && row.status !== 'paid',
          ).length,
        }));
      return { role: 'field_officer', district, farmers, escalations: visibleEscalations(principal) };
    }
    case 'expert':
      return { role: 'expert', escalations: visibleEscalations(principal) };
    case 'admin': {
      const ordersByStatus: Record<string, number> = {};
      for (const order of data.orders) {
        ordersByStatus[order.status] = (ordersByStatus[order.status] ?? 0) + 1;
      }
      return {
        role: 'admin',
        farmers: data.farmers.length,
        ordersByStatus,
        openEscalations: countOpenEscalations(),
      };
    }
  }
}

export function farmerName(farmerId: string): string {
  return farmerRecord(farmerId)?.name ?? farmerId;
}
