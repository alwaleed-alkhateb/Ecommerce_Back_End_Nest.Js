import { CouponController } from './coupon.controller';

describe('CouponController update (expiry date check)', () => {
  const service = { update: jest.fn() };
  const controller = new CouponController(service as never);

  beforeEach(() => service.update.mockClear());

  it('allows an update that does not touch the date', () => {
    void controller.update('1', { discount: 15 });
    expect(service.update).toHaveBeenCalledWith('1', { discount: 15 });
  });

  it('allows a future date', () => {
    void controller.update('1', { expireDate: '2999-01-01' });
    expect(service.update).toHaveBeenCalled();
  });

  it('rejects a past date', () => {
    expect(() => controller.update('1', { expireDate: '2000-01-01' })).toThrow(
      "Coupon can't be expired",
    );
    expect(service.update).not.toHaveBeenCalled();
  });
});
