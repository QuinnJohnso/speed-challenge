import { DeployFunction } from "hardhat-deploy/types";
import { HardhatRuntimeEnvironment } from "hardhat/types";

const func: DeployFunction = async function (hre: HardhatRuntimeEnvironment) {
  const { deployer } = await hre.getNamedAccounts();
  const { deploy } = hre.deployments;

  const deployed = await deploy("SpeedChallenge", {
    from: deployer,
    log: true,
  });

  console.log(`SpeedChallenge contract: `, deployed.address);
};
export default func;
func.id = "deploy_speed_challenge"; // id required to prevent reexecution
func.tags = ["SpeedChallenge"];

