import { ethers } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying contracts with account:", deployer.address);

  const MDLCoin = await ethers.getContractFactory("MDLCoin");
  const mdCoin = await MDLCoin.deploy(deployer.address);
  await mdCoin.waitForDeployment();
  const mdCoinAddress = await mdCoin.getAddress();
  console.log("MDLCoin deployed to:", mdCoinAddress);

  const MDLedgerV2 = await ethers.getContractFactory("MDLedgerV2");
  const mdLedger = await MDLedgerV2.deploy(deployer.address);
  await mdLedger.waitForDeployment();
  const mdLedgerAddress = await mdLedger.getAddress();
  console.log("MDLedgerV2 deployed to:", mdLedgerAddress);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
