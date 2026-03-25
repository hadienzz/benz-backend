import { NextFunction, Request, Response } from "express";

import { APIResponse } from "../../utils/response.util";
import { rewardService } from "./reward.service";
import { RewardHistoryQuery } from "./reward.schema";

const listActiveRewards = async (
  req: Request,
  res: Response<APIResponse>,
  next: NextFunction,
) => {
  try {
    const data = await rewardService.listActiveRewards();

    res.status(200).json({
      status: "success",
      message: "Rewards fetched successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

const getRewardDetail = async (
  req: Request,
  res: Response<APIResponse>,
  next: NextFunction,
) => {
  try {
    const { rewardId } = req.params as unknown as { rewardId: string };
    const data = await rewardService.getRewardDetail(rewardId);

    res.status(200).json({
      status: "success",
      message: "Reward fetched successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

const redeemReward = async (
  req: Request,
  res: Response<APIResponse>,
  next: NextFunction,
) => {
  try {
    const { rewardId } = req.params as unknown as { rewardId: string };
    const data = await rewardService.redeemReward(
      req.user!.id,
      rewardId,
    );

    res.status(200).json({
      status: "success",
      message: "Reward redeemed successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

const listCurrentUserRedemptionHistory = async (
  req: Request,
  res: Response<APIResponse>,
  next: NextFunction,
) => {
  try {
    const query = req.query as unknown as RewardHistoryQuery;
    const data = await rewardService.listCurrentUserRedemptionHistory(
      req.user!.id,
      query,
    );

    res.status(200).json({
      status: "success",
      message: "Reward redemption history fetched successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

const createReward = async (
  req: Request,
  res: Response<APIResponse>,
  next: NextFunction,
) => {
  try {
    const data = await rewardService.createReward(req.body);

    res.status(201).json({
      status: "success",
      message: "Reward created successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

const updateReward = async (
  req: Request,
  res: Response<APIResponse>,
  next: NextFunction,
) => {
  try {
    const { rewardId } = req.params as unknown as { rewardId: string };
    const data = await rewardService.updateReward(rewardId, req.body);

    res.status(200).json({
      status: "success",
      message: "Reward updated successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

const deactivateReward = async (
  req: Request,
  res: Response<APIResponse>,
  next: NextFunction,
) => {
  try {
    const { rewardId } = req.params as unknown as { rewardId: string };
    const data = await rewardService.deactivateReward(rewardId);

    res.status(200).json({
      status: "success",
      message: "Reward deactivated successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const rewardController = {
  listActiveRewards,
  getRewardDetail,
  redeemReward,
  listCurrentUserRedemptionHistory,
  createReward,
  updateReward,
  deactivateReward,
};
