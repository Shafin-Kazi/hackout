import { ethers } from 'ethers';

// Smart Contract ABIs (you'll need to replace these with your actual contract ABIs)
const SUBSIDY_CONTRACT_ABI = [
  "function createProject(string memory projectId, uint256 totalAmount, address beneficiary) external",
  "function addMilestone(string memory projectId, uint256 milestoneIndex, uint256 amount) external",
  "function verifyMilestone(string memory projectId, uint256 milestoneIndex) external",
  "function disburseSubsidy(string memory projectId, uint256 milestoneIndex) external",
  "function getProjectDetails(string memory projectId) external view returns (tuple(uint256 totalAmount, uint256 disbursed, address beneficiary, bool completed))",
  "event ProjectCreated(string indexed projectId, uint256 totalAmount, address beneficiary)",
  "event MilestoneVerified(string indexed projectId, uint256 milestoneIndex, uint256 amount)",
  "event SubsidyDisbursed(string indexed projectId, uint256 milestoneIndex, uint256 amount, address beneficiary)"
];

const AUDIT_CONTRACT_ABI = [
  "function logAction(string memory action, string memory entityId, string memory details) external",
  "function getAuditTrail(string memory entityId) external view returns (tuple(string action, string details, uint256 timestamp)[])",
  "event ActionLogged(string indexed entityId, string action, uint256 timestamp)"
];

class BlockchainService {
  private provider: ethers.Provider;
  private signer: ethers.Signer;
  private subsidyContract: ethers.Contract;
  private auditContract: ethers.Contract;

  constructor() {
    const rpcUrl = process.env.ETHEREUM_RPC_URL;
    const privateKey = process.env.ADMIN_PRIVATE_KEY;
    const subsidyContractAddress = process.env.SUBSIDY_CONTRACT_ADDRESS;
    const auditContractAddress = process.env.AUDIT_CONTRACT_ADDRESS;

    if (!rpcUrl || !privateKey || !subsidyContractAddress || !auditContractAddress) {
      throw new Error('Missing blockchain configuration in environment variables');
    }

    this.provider = new ethers.JsonRpcProvider(rpcUrl);
    this.signer = new ethers.Wallet(privateKey, this.provider);
    this.subsidyContract = new ethers.Contract(subsidyContractAddress, SUBSIDY_CONTRACT_ABI, this.signer);
    this.auditContract = new ethers.Contract(auditContractAddress, AUDIT_CONTRACT_ABI, this.signer);
  }

  // Create a new project on blockchain
  async createProject(projectId: string, totalAmount: number, beneficiaryAddress: string): Promise<string> {
    try {
      const amountInWei = ethers.parseEther(totalAmount.toString());
      const tx = await this.subsidyContract.createProject(projectId, amountInWei, beneficiaryAddress);
      await tx.wait();
      return tx.hash;
    } catch (error) {
      console.error('Error creating project on blockchain:', error);
      throw error;
    }
  }

  // Add milestone to project
  async addMilestone(projectId: string, milestoneIndex: number, amount: number): Promise<string> {
    try {
      const amountInWei = ethers.parseEther(amount.toString());
      const tx = await this.subsidyContract.addMilestone(projectId, milestoneIndex, amountInWei);
      await tx.wait();
      return tx.hash;
    } catch (error) {
      console.error('Error adding milestone on blockchain:', error);
      throw error;
    }
  }

  // Verify milestone completion
  async verifyMilestone(projectId: string, milestoneIndex: number): Promise<string> {
    try {
      const tx = await this.subsidyContract.verifyMilestone(projectId, milestoneIndex);
      await tx.wait();
      return tx.hash;
    } catch (error) {
      console.error('Error verifying milestone on blockchain:', error);
      throw error;
    }
  }

  // Disburse subsidy for completed milestone
  async disburseSubsidy(projectId: string, milestoneIndex: number): Promise<string> {
    try {
      const tx = await this.subsidyContract.disburseSubsidy(projectId, milestoneIndex);
      await tx.wait();
      return tx.hash;
    } catch (error) {
      console.error('Error disbursing subsidy on blockchain:', error);
      throw error;
    }
  }

  // Get project details from blockchain
  async getProjectDetails(projectId: string): Promise<any> {
    try {
      const details = await this.subsidyContract.getProjectDetails(projectId);
      return {
        totalAmount: ethers.formatEther(details.totalAmount),
        disbursed: ethers.formatEther(details.disbursed),
        beneficiary: details.beneficiary,
        completed: details.completed
      };
    } catch (error) {
      console.error('Error getting project details from blockchain:', error);
      throw error;
    }
  }

  // Log audit action on blockchain
  async logAuditAction(action: string, entityId: string, details: string): Promise<string> {
    try {
      const tx = await this.auditContract.logAction(action, entityId, details);
      await tx.wait();
      return tx.hash;
    } catch (error) {
      console.error('Error logging audit action on blockchain:', error);
      throw error;
    }
  }

  // Get audit trail from blockchain
  async getAuditTrail(entityId: string): Promise<any[]> {
    try {
      const trail = await this.auditContract.getAuditTrail(entityId);
      return trail.map((entry: any) => ({
        action: entry.action,
        details: entry.details,
        timestamp: new Date(Number(entry.timestamp) * 1000)
      }));
    } catch (error) {
      console.error('Error getting audit trail from blockchain:', error);
      throw error;
    }
  }

  // Get current gas price
  async getGasPrice(): Promise<bigint> {
    try {
      const feeData = await this.provider.getFeeData();
      return feeData.gasPrice || BigInt(0);
    } catch (error) {
      console.error('Error getting gas price:', error);
      throw error;
    }
  }

  // Get account balance
  async getBalance(address: string): Promise<string> {
    try {
      const balance = await this.provider.getBalance(address);
      return ethers.formatEther(balance);
    } catch (error) {
      console.error('Error getting balance:', error);
      throw error;
    }
  }

  // Validate Ethereum address
  isValidAddress(address: string): boolean {
    return ethers.isAddress(address);
  }
}

export const blockchainService = new BlockchainService();
export default blockchainService;
